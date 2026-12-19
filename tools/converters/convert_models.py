"""Build standalone GLB 2.0 files for the archived Dragon Force meshes."""

import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import struct
from tempfile import TemporaryDirectory

import assimp_py as ai
import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / "assets/original/models"
TEXTURES = ROOT / "assets/original/textures"
OUTPUT = ROOT / "assets/converted/models"
FLAGS = (ai.Process_Triangulate | ai.Process_JoinIdenticalVertices |
         ai.Process_GenNormals | ai.Process_FlipUVs)
# Paths follow the calls to CMesh::LoadMesh[Dir] in the original game.
GAME = {
    "skybox2.x": "skybox",
    "sc20.x": "player",
    "scPatrol.x": "patrol",
    "Spacecraft/Engine/RocketMotor.x": "engine",
    "Spacecraft/Missile/cannon1.x": "missile",
    "stationv4.x": "station",
    "SupplyRepair.X": "supply",
    "hspace.X": "hyperspace",
    "city/the_city.x": "island",
    "dragon/dragon.x": "dragon",
}
ALIASES = {
    "cannon1.x": "Spacecraft/Missile/cannon1.x",
    "Spacecraft/Missile/LaserBlast.X": "LaserBlast.X",
    "Spacecraft/Model/sc20.x": "sc20.x",
}
UNLIT = {"skybox2", "hspace", "_hspace", "hspace2", "RocketMotor", "cannon1", "LaserBlast"}
ADDITIVE = {"RocketMotor", "cannon1", "LaserBlast"}
FPS = 30  # The X animation sets do not supply a tick rate.


def import_scene(source, temp):
    """Repair two known exporter quirks on a temporary copy only."""
    raw = source.read_bytes()
    # One final, empty pivot confuses Assimp's X parser. Verify it has no mesh data.
    pivot = re.search(rb"(?m)^(?:Frame|Mesh) axel\s*\{", raw)
    if pivot:
        suffix = raw[pivot.start():]
        if (not re.search(rb"Mesh\s*(?:axel)?\s*\{\s*0;\s*;\s*0;", suffix)
                or len(re.findall(rb"\bMesh\b", suffix)) != 1):
            raise ValueError(f"Unexpected axel object in {source}")
        raw = raw[:pivot.start()]
        raw += b"}" * (raw.count(b"{") - raw.count(b"}"))
    # Some older, binary reference files use lower-case object names. Match
    # complete length-prefixed X NAME tokens, not arbitrary bytes in the geometry.
    if b"ViewpointCopyright" in raw:
        for token in (b"Mesh", b"MeshNormals", b"MeshTextureCoords"):
            prefix = struct.pack("<HI", 1, len(token))
            raw = raw.replace(prefix + token.lower(), prefix + token)
    tmp = temp / ("input" + source.suffix.lower())
    tmp.write_bytes(raw)
    scene = ai.import_file(str(tmp), FLAGS)
    if not scene.meshes:
        raise ValueError(f"No meshes in {source}")
    return scene


def resolve_texture(source, name):
    # LoadMesh never sets a base folder for the engine or missile. The files
    # beside those meshes differ from the root images used by the game.
    folder = source.parent.name if source.parent.name in ("city", "dragon") else ""
    name = Path(name.replace("\\", "/")).name.lower()
    if name in ("spacecraft_textures_design3.jpg", "spacecraft_textures_design3.png"):
        name = "spacecra" + Path(name).suffix
    if name == "earth.bmp" and source.name == "sphere.x":
        return None
    return next(p for p in (TEXTURES / folder).iterdir() if p.name.lower() == name)


def unit(v):
    norms = np.linalg.norm(v, axis=1, keepdims=True)
    if np.any(norms < 1e-10):
        raise ValueError("Cannot normalize a zero vector")
    return v / norms


def traverse(node, parent=np.eye(4)):
    world = parent @ node.transformation
    yield node, world
    for child in node.children:
        yield from traverse(child, world)


class GLB:
    """Pack little-endian, tightly packed accessors and embedded images."""

    def __init__(self, source):
        self.source = source
        self.data = bytearray()
        self.doc = {
            "asset": {"version": "2.0", "generator": "Dragon Force asset converter",
                      "extras": {"source": source.relative_to(MODELS).as_posix()}},
            "scene": 0, "scenes": [{"nodes": []}],
        }
        self.textures = {}
        self.materials = {}
        self.substitutions = {}
        self.animated = {}
        self.bind_helpers = []
        self.triangles = 0
        self.bounds = np.array([[np.inf] * 3, [-np.inf] * 3])

    def add(self, table, item):
        items = self.doc.setdefault(table, [])
        items.append(item)
        return len(items) - 1

    def view(self, b, target=None):
        self.data.extend(b"\0" * (-len(self.data) % 4))
        view = {"buffer": 0, "byteOffset": len(self.data), "byteLength": len(b)}
        if target:
            view["target"] = target
        self.data.extend(b)
        return self.add("bufferViews", view)

    def accessor(self, values, kind, dtype="<f4", target=None, bounds=False):
        a = np.asarray(values, dtype=dtype).reshape(len(values), -1)
        if not np.isfinite(a).all() or a.shape[1] != {
                "SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[kind]:
            raise ValueError(f"Invalid {kind} data")
        entry = {"bufferView": self.view(a.tobytes(), target), "type": kind,
                 "componentType": {"<f4": 5126, "<u2": 5123, "<u4": 5125, "u1": 5121}[dtype],
                 "count": len(a)}
        if bounds:
            entry.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        return self.add("accessors", entry)

    def texture(self, path):
        if path not in self.textures:
            ext = path.suffix.lower()
            if ext == ".bmp":
                with Image.open(path) as im, io.BytesIO() as out:
                    im.convert("RGB").save(out, "PNG")
                    data = out.getvalue()
            else:
                data = path.read_bytes()
            image = self.add("images", {
                "name": path.relative_to(TEXTURES).as_posix(),
                "mimeType": "image/jpeg" if ext == ".jpg" else "image/png",
                "bufferView": self.view(data),
            })
            self.textures[path] = self.add("textures", {"source": image})
        return self.textures[path]

    def material(self, scene, index, has_uv):
        if (index, has_uv) in self.materials:
            return self.materials[index, has_uv]
        m = scene.materials[index]
        color = list(m.get("COLOR_DIFFUSE", [1, 1, 1]))
        if len(color) == 3:
            color.append(m.get("OPACITY", 1))
        pbr = {"baseColorFactor": np.clip(color, 0, 1).tolist(),
               "metallicFactor": 0, "roughnessFactor": 0.8}
        mat = {"name": m.get("NAME") or f"material-{index}", "doubleSided": True,
               "pbrMetallicRoughness": pbr}
        ref = m.get("TEXTURE_BASE")
        if ref and has_uv:
            path = resolve_texture(self.source, ref)
            if path:
                pbr["baseColorTexture"] = {"index": self.texture(path)}
            if not path or path.name.lower() != ref.lower():
                self.substitutions[ref] = path.name if path else None
        if color[3] < 1:
            mat["alphaMode"] = "BLEND"
        if self.source.stem in UNLIT:
            mat["extensions"] = {"KHR_materials_unlit": {}}
            self.doc["extensionsUsed"] = ["KHR_materials_unlit"]
        if self.source.stem in ADDITIVE:
            mat["extras"] = {"legacyBlending": "additive"}
        self.materials[index, has_uv] = self.add("materials", mat)
        return self.materials[index, has_uv]

    def primitive(self, scene, mesh, world, joints):
        linear = world[:3, :3]
        v = np.asarray(mesh.vertices).reshape(-1, 3) @ linear.T + world[:3, 3]
        self.bounds[0] = np.minimum(self.bounds[0], v.min(0))
        self.bounds[1] = np.maximum(self.bounds[1], v.max(0))
        normal = np.asarray(mesh.normals).reshape(-1, 3) @ np.linalg.inv(linear)
        ids = np.asarray(mesh.indices).reshape(-1, 3)
        if np.linalg.det(linear) < 0:
            ids = ids[:, ::-1]
        # A few archived triangles have no area. Keep the original topology,
        # and give vertices lacking any usable normal a finite fallback.
        normal[np.linalg.norm(normal, axis=1) < 1e-10] = [0, 1, 0]
        attrs = {"POSITION": self.accessor(v, "VEC3", target=34962, bounds=True),
                 "NORMAL": self.accessor(unit(normal), "VEC3", target=34962)}
        material = self.material(scene, mesh.material_index, bool(mesh.texcoords))
        if "baseColorTexture" in self.doc["materials"][material]["pbrMetallicRoughness"]:
            uv = np.asarray(mesh.texcoords[0]).reshape(-1, 2)
            attrs["TEXCOORD_0"] = self.accessor(uv, "VEC2", target=34962)
        if mesh.bones:
            # Three.js uses a single vec4 of joint influences.
            w = np.zeros((len(v), len(joints)))
            for bone in mesh.bones:
                w[np.asarray(bone.weight_vertex_ids), joints[bone.name]] = bone.weights
            top = np.argsort(-w, axis=1, kind="stable")[:, :4]
            weights = np.take_along_axis(w, top, axis=1)
            weights /= weights.sum(axis=1, keepdims=True)
            top[weights == 0] = 0
            attrs["JOINTS_0"] = self.accessor(top, "VEC4", "u1", 34962)
            attrs["WEIGHTS_0"] = self.accessor(weights, "VEC4", target=34962)
        self.triangles += len(ids)
        idx = self.accessor(ids.ravel(), "SCALAR", "<u2" if len(v) < 65536 else "<u4", 34963)
        return {"attributes": attrs, "indices": idx, "material": material}

    def save(self, path):
        self.doc["buffers"] = [{"byteLength": len(self.data)}]
        header = json.dumps(self.doc, separators=(",", ":"), allow_nan=False).encode()
        header += b" " * (-len(header) % 4)
        self.data.extend(b"\0" * (-len(self.data) % 4))
        binary = (struct.pack("<4sIII4s", b"glTF", 2, 28 + len(header) + len(self.data),
                              len(header), b"JSON") + header +
                  struct.pack("<I4s", len(self.data), b"BIN\0") + self.data)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(binary)


def dragon_skin(glb, scene):
    """Fit the rig to the baked static mesh, keeping the bind pose as default."""
    nodes = {n.name: n for n, _ in traverse(scene.root_node)}
    world = {n.name: w for n, w in traverse(scene.root_node)}
    # Assimp collapses an unnamed mesh frame into Dragon. The original
    # SkinWeights matrices are relative to the outer Dragon frame, excluding
    # that mesh-only offset. Applying it twice displaces the jaw and feet.
    block = glb.source.read_text(encoding="ascii").split("Frame Dragon {", 1)[1]
    values = block.split("FrameTransformMatrix {", 1)[1].split(";;", 1)[0]
    flip = np.diag([1, 1, -1, 1])
    mesh_world = flip @ np.fromstring(values, sep=",").reshape(4, 4).T @ flip
    offsets = {}
    for mesh in scene.meshes:
        for bone in mesh.bones:
            offsets[bone.name] = np.array(bone.offset_matrix)
    if set(offsets) != {c.node_name for c in scene.animations[0].channels}:
        raise ValueError("Unexpected dragon skeleton")

    # The X mesh and skeleton have separate scene frames. Bake mesh vertices
    # into model space and derive joint rest poses from the inverse binds.
    bind = {name: mesh_world @ np.linalg.inv(offset) for name, offset in offsets.items()}
    pelvis = "Bone-pelvis"
    frame = np.eye(4)
    frame[:3, :3] = Rotation.from_matrix(mesh_world[:3, :3] / np.linalg.norm(
        mesh_world[:3, 0])).as_matrix() @ world["Dummy01"][:3, :3]
    frame[:3, 3] = bind[pelvis][:3, 3] - frame[:3, :3] @ np.asarray(nodes[pelvis].transformation)[:3, 3]
    root = glb.add("nodes", {"name": "Armature", "matrix": frame.T.ravel().tolist()})
    glb.doc["scenes"][0]["nodes"].append(root)
    joints = {name: i for i, name in enumerate(offsets)}
    joint_nodes = {}
    inverse = []
    for name in joints:
        parent = nodes[name].parent_name
        local = np.linalg.solve(bind.get(parent, frame), bind[name])
        # The wings have sheared bind transforms. glTF animation only supports
        # TRS. Split each linear part into rotation, scale and a second rotation
        # on the joint so the default silhouette matches the original exactly.
        u, scale, vt = np.linalg.svd(local[:3, :3])
        if np.linalg.det(u) < 0:
            u[:, -1] *= -1
            vt[-1] *= -1
        joint = glb.add("nodes", {"name": name,
                                  "rotation": Rotation.from_matrix(vt).as_quat().tolist()})
        joint_nodes[name] = joint
        glb.bind_helpers.append(joint)
        node = {"name": name + "_pose", "translation": local[:3, 3].tolist(),
                "rotation": Rotation.from_matrix(u).as_quat().tolist(),
                "scale": scale.tolist(), "children": [joint]}
        glb.animated[name] = glb.add("nodes", node)
        inverse.append(np.linalg.inv(bind[name]).T)
    for name, index in glb.animated.items():
        parent = joint_nodes.get(nodes[name].parent_name, root)
        glb.doc["nodes"][parent].setdefault("children", []).append(index)
    glb.add("skins", {"name": "Dragon", "joints": list(joint_nodes.values()),
                      "skeleton": root, "inverseBindMatrices": glb.accessor(inverse, "MAT4")})
    return joints


def animate(glb, anim):
    clip = {"name": anim.name, "samplers": [], "channels": []}
    times = {}
    for track in anim.channels:
        for key, dest, size in (("position", "translation", 3),
                                ("rotation", "rotation", 4), ("scaling", "scale", 3)):
            t = np.asarray(getattr(track, key + "_key_times")) / (anim.ticks_per_second or FPS)
            if not len(t):
                continue
            if tuple(t) not in times:
                times[tuple(t)] = glb.accessor(t, "SCALAR", bounds=True)
            values = np.asarray(getattr(track, key + "_key_values")).reshape(-1, size)
            if key == "rotation":
                values = unit(values)
                for i in range(1, len(values)):
                    if np.dot(values[i - 1], values[i]) < 0:
                        values[i] *= -1
            out = glb.accessor(values, f"VEC{size}")
            clip["channels"].append({"sampler": len(clip["samplers"]),
                                     "target": {"node": glb.animated[track.node_name], "path": dest}})
            clip["samplers"].append({"input": times[tuple(t)], "output": out})
    if glb.bind_helpers:
        # Authored animation matrices already contain the complete joint pose.
        # Disable the additional rest rotation for the duration of the clip.
        identity = {"input": glb.accessor([0], "SCALAR", bounds=True),
                    "output": glb.accessor([[0, 0, 0, 1]], "VEC4")}
        clip["samplers"].append(identity)
        for joint in glb.bind_helpers:
            clip["channels"].append({"sampler": len(clip["samplers"]) - 1,
                                     "target": {"node": joint, "path": "rotation"}})
    glb.add("animations", clip)


def convert(source, target, temp):
    scene = import_scene(source, temp)
    glb = GLB(source)
    joints = dragon_skin(glb, scene) if source.name == "dragon.x" else {}
    for node, world in traverse(scene.root_node):
        if not node.mesh_indices:
            continue
        name = node.name if node.name and not node.name.startswith("$") else source.stem
        parts = [glb.primitive(scene, scene.meshes[i], world, joints) for i in node.mesh_indices]
        entry = {"name": name, "mesh": glb.add("meshes", {"name": name, "primitives": parts})}
        if joints:
            entry["skin"] = 0
        index = glb.add("nodes", entry)
        glb.doc["scenes"][0]["nodes"].append(index)
        if scene.animations and not joints:
            if not np.allclose(world, np.eye(4)):
                raise ValueError("Animated node requires an unbaked transform")
            glb.animated[name] = index
    for animation in scene.animations:
        animate(glb, animation)
    raw = source.read_bytes()
    notice = re.search(rb"\(c\) Copyright Viewpoint[ -~]+", raw)
    if notice:
        glb.doc["asset"]["copyright"] = notice[0].decode()
    glb.save(target)
    return {
        "triangles": glb.triangles,
        "bounds": glb.bounds.round(4).tolist(),
        "textures": [v["name"] for v in glb.doc.get("images", [])],
        "animations": [v.name for v in scene.animations],
        **({"textureSubstitutions": glb.substitutions} if glb.substitutions else {}),
    }


def build(output):
    records = []
    sources = sorted(p.relative_to(MODELS).as_posix() for p in MODELS.rglob("*")
                     if p.suffix.lower() in (".x", ".3ds"))
    for copy, primary in ALIASES.items():
        if (MODELS / copy).read_bytes() != (MODELS / primary).read_bytes():
            raise ValueError(f"Distinct model found at {copy}")
    with TemporaryDirectory() as folder:
        for rel in sources:
            if rel in ALIASES:
                continue
            src = MODELS / rel
            suffix = "-3ds.glb" if src.suffix.lower() == ".3ds" else ".glb"
            out = (Path(rel).parent / (src.stem + suffix)).as_posix()
            record = {
                "role": GAME.get(rel, "reference" if rel.startswith("xFiles/") else "development"),
                "source": rel, "aliases": [a for a, b in ALIASES.items() if b == rel],
                "sourceSha256": hashlib.sha256(src.read_bytes()).hexdigest(),
                "file": out,
            }
            record.update(convert(src, output / out, Path(folder)))
            records.append(record)
    manifest = {"schemaVersion": 1, "coordinateSystem": "right-handed, +Y up",
                "units": "source units", "models": records}
    (output / "manifest.json").write_bytes((json.dumps(manifest, indent=2) + "\n").encode())
    print(f"Converted {len(sources)} sources to {len(records)} unique GLBs")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare a fresh build with committed files")
    if not parser.parse_args().check:
        build(OUTPUT)
    else:
        with TemporaryDirectory() as folder:
            tmp = Path(folder)
            build(tmp)
            def files(root):
                return {p.relative_to(root): p.read_bytes() for p in root.rglob("*") if p.is_file()}
            actual, expected = files(tmp), files(OUTPUT)
            changes = sorted(name for name in actual.keys() | expected.keys()
                             if actual.get(name) != expected.get(name))
            if changes:
                raise SystemExit("Changed model files: " + ", ".join(map(str, changes)))
            print("Model files match")
