"""Build the departure station in its original frame, preserving the launch path."""

from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from PIL import Image

from city_materials import cladding
from convert_models import GLB, MODELS, ROOT, import_scene, traverse, unit

SOURCE = MODELS / "stationv4.x"
# Work in the launch camera's coordinates. Undo the runtime scale and half
# turn when writing the GLB so that the original pivot remains usable.
SCALE = np.array([-2.5, -2.5, 2.5])
CENTRE = 3.081


def hull():
    with TemporaryDirectory() as folder:
        scene = import_scene(SOURCE, Path(folder))
        (node, world), = [(node, w) for node, w in traverse(scene.root_node) if node.mesh_indices]
        mesh = scene.meshes[node.mesh_indices[0]]
        points = np.asarray(mesh.vertices).reshape(-1, 3) @ world[:3, :3].T + world[:3, 3]
        faces = np.asarray(mesh.indices, dtype=int).reshape(-1, 3)
        triangles = points[faces] * SCALE
    # The station export includes overlapping triangles with different UVs,
    # including three copies of the starboard half of the flight deck.
    _, ids = np.unique(triangles.reshape(-1, 3).round(3), axis=0, return_inverse=True)
    _, first = np.unique(np.sort(ids.reshape(-1, 3), axis=1), axis=0, return_index=True)
    return triangles[np.sort(first)]


def ceiling():
    """An inward-facing vaulted liner between the aft collar and the gate."""
    u = np.linspace(-1, 1, 13)

    def profile(z, inset):
        t = (z-35.55) / (94.246-35.55)
        half = 20.4 + 14.2*t
        spring = 7.5 + 1.57*t
        rise = 13.5 * (1-t*t)
        return np.column_stack((CENTRE+half*u, spring+rise*(1-u*u)-inset, np.full_like(u, z)))

    # The final section meets the bottom of the outward-facing gate plate.
    # Fold the liner down at each frame, keeping the flanges crisp.
    stations = [(35.55, 0)]
    for z in (39, 50, 61, 72, 83, 93.4):
        stations += [(z-.58, 0), (z-.5, .47), (z+.5, .47), (z+.58, 0)]
    stations.append((94.246, 0))
    rows = np.stack([profile(z, depth) for z, depth in stations])
    # +X crossed with +Z points down towards the ship.
    strips = np.stack([rows[:-1,:-1], rows[:-1,1:], rows[1:,1:], rows[1:,:-1]], axis=2)
    return strips[:, :, [[0,1,2],[0,2,3]]].reshape(-1,3,3)


def smooth(triangles):
    """Average by corner angle through UV seams, retaining hard panel edges."""
    a, b, c = triangles.transpose(1,0,2)
    face = unit(np.cross(b-a, c-a))
    edges = np.roll(triangles, -1, axis=1)-triangles
    edges /= np.linalg.norm(edges, axis=2, keepdims=True)
    angle = np.arccos(np.clip(-(edges*np.roll(edges, 1, axis=1)).sum(2), -1, 1))
    _, ids = np.unique(triangles.reshape(-1,3).round(3), axis=0, return_inverse=True)
    order = np.argsort(ids.ravel())
    normals = np.empty((len(order),3))
    for corners in np.split(order, np.cumsum(np.bincount(ids.ravel()))[:-1]):
        adjacent = face[corners//3]
        weights = (adjacent @ adjacent.T > np.cos(np.radians(42))) * angle.ravel()[corners]
        normals[corners] = weights @ adjacent
    return face, unit(normals).round(6)


def primitive(glb, triangles, material, lining=False):
    face, normals = smooth(triangles)
    xyz = triangles.reshape(-1,3)
    # Use one continuous projection across the deck and the hub's front
    # plate. The original centre triangles used unrelated rotated UVs.
    axis = np.repeat(abs(face).argmax(1),3)
    x, y, z = xyz.T
    if lining:
        uv = np.column_stack((x-CENTRE, z + .35*y)) / 22
    else:
        u = np.where(axis==0, z, x-CENTRE)
        v = np.where(axis==1, z, -y)
        uv = np.column_stack((u,v)) / 32
    values = np.column_stack((xyz/SCALE, normals*np.sign(SCALE), uv))
    verts, ids = np.unique(values.astype("<f4"), axis=0, return_inverse=True)
    attrs = {
        "POSITION": glb.accessor(verts[:,:3], "VEC3", target=34962, bounds=True),
        "NORMAL": glb.accessor(verts[:,3:6], "VEC3", target=34962),
        "TEXCOORD_0": glb.accessor(verts[:,6:], "VEC2", target=34962),
    }
    indices = glb.accessor(ids.ravel(), "SCALAR", "<u2", 34963)
    return dict(attributes=attrs, indices=indices, material=material)


def build():
    glb = GLB(SOURCE)
    glb.doc["asset"]["generator"] = "Dragon Force launch station"
    # Share one tiled, riveted alloy finish between the hull and vault.
    pixels, _ = cladding("alloy")
    with BytesIO() as stream:
        Image.fromarray(np.clip(pixels,0,255).astype(np.uint8)).save(stream, "JPEG", quality=88)
        image = glb.add("images", dict(name="Alloy", mimeType="image/jpeg",
                                       bufferView=glb.view(stream.getvalue())))
    texture = glb.add("textures", dict(source=image))
    parts = []
    for name, data, lining in [("Station", hull(), False), ("Launch vault", ceiling(), True)]:
        pbr = dict(baseColorTexture=dict(index=texture), metallicFactor=.27, roughnessFactor=.59)
        material = glb.add("materials", dict(name=name, doubleSided=not lining,
                                            pbrMetallicRoughness=pbr))
        parts.append(primitive(glb, data, material, lining))
    mesh = glb.add("meshes", dict(name="Departure station", primitives=parts))
    glb.doc["scenes"][0]["nodes"].append(glb.add("nodes", dict(name="Station", mesh=mesh)))
    path = ROOT / "assets/station/launch.glb"
    path.parent.mkdir(exist_ok=True)
    glb.save(path)


if __name__ == "__main__":
    build()
