"""Regression tests that read the published GLBs independently of Assimp."""

import hashlib
from io import BytesIO
import json
from pathlib import Path
import struct
import unittest

import numpy as np
from PIL import Image
from scipy.spatial.transform import Rotation

ROOT = Path(__file__).resolve().parents[2] / "assets"
OUT = ROOT / "converted/models"
ORIGINAL = ROOT / "original/models"


class Model:
    def __init__(self, path):
        f = BytesIO((OUT / path).read_bytes())
        magic, version, size, length, chunk = struct.unpack("<4sIII4s", f.read(20))
        if (magic, version, chunk) != (b"glTF", 2, b"JSON") or size != f.getbuffer().nbytes:
            raise ValueError(path)
        self.doc = json.loads(f.read(length))
        length, chunk = struct.unpack("<I4s", f.read(8))
        self.binary = f.read()
        if chunk != b"BIN\0" or len(self.binary) != length:
            raise ValueError(path)
        self.parts = [p for mesh in self.doc["meshes"] for p in mesh["primitives"]]

    def view(self, index):
        v = self.doc["bufferViews"][index]
        start = v.get("byteOffset", 0)
        return self.binary[start:start + v["byteLength"]]

    def data(self, index):
        a = self.doc["accessors"][index]
        dtype = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[a["componentType"]]
        return np.frombuffer(self.view(a["bufferView"]), dtype).reshape(a["count"], -1)

    def positions(self):
        return np.vstack([self.data(p["attributes"]["POSITION"]) for p in self.parts])


class PublishedModels(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.records = json.loads((OUT / "manifest.json").read_bytes())["models"]

    def test_source_coverage(self):
        sources = {p.relative_to(ORIGINAL).as_posix() for p in ORIGINAL.rglob("*")
                   if p.suffix.lower() in (".x", ".3ds")}
        self.assertCountEqual([s for r in self.records for s in [r["source"], *r["aliases"]]], sources)
        self.assertCountEqual([r["file"] for r in self.records],
                              [p.relative_to(OUT).as_posix() for p in OUT.rglob("*.glb")])
        for r in self.records:
            for source in [r["source"], *r["aliases"]]:
                self.assertEqual(hashlib.sha256((ORIGINAL / source).read_bytes()).hexdigest(),
                                 r["sourceSha256"])

    def test_embedded_textures_and_geometry(self):
        gameplay = {"skybox", "player", "patrol", "engine", "missile", "station", "supply",
                    "hyperspace", "island", "dragon"}
        self.assertCountEqual([r["role"] for r in self.records if r["role"] in gameplay], gameplay)
        for r in self.records:
            with self.subTest(file=r["file"]):
                m = Model(r["file"])
                self.assertGreater(len(m.parts), 0)
                self.assertNotIn("uri", m.doc["buffers"][0])
                self.assertEqual(r["textures"], [im["name"] for im in m.doc.get("images", [])])
                for image in m.doc.get("images", []):
                    src = ROOT / "original/textures" / image["name"]
                    with Image.open(src) as orig, Image.open(BytesIO(m.view(image["bufferView"]))) as im:
                        self.assertEqual(im.size, orig.size)
                        self.assertEqual(im.convert("RGBA").tobytes(), orig.convert("RGBA").tobytes())
                count = 0
                for p in m.parts:
                    attr = p["attributes"]
                    pos = m.data(attr["POSITION"])
                    self.assertTrue(np.isfinite(pos).all())
                    indices = m.data(p["indices"])
                    self.assertLess(indices.max(), len(pos))
                    self.assertEqual(len(indices) % 3, 0)
                    count += len(indices) // 3
                    np.testing.assert_allclose(np.linalg.norm(m.data(attr["NORMAL"]), axis=1), 1,
                                               atol=1e-5)
                    if r["role"] in gameplay:
                        material = m.doc["materials"][p["material"]]["pbrMetallicRoughness"]
                        self.assertIn("baseColorTexture", material)
                        self.assertEqual(m.data(attr["TEXCOORD_0"]).shape, (len(pos), 2))
                self.assertEqual(count, r["triangles"])
                pts = m.positions()
                np.testing.assert_allclose([pts.min(0), pts.max(0)], r["bounds"], atol=0.0001)

    def test_spacecraft_handedness_and_uv(self):
        ship = Model("sc20.glb")
        a = ship.parts[0]["attributes"]
        # Anchor to one authored seam vertex, even if an importer reorders vertices.
        pos = ship.data(a["POSITION"])
        uv = ship.data(a["TEXCOORD_0"])
        mask = np.linalg.norm(pos - [-23.652071, -18.751560, 74.126381], axis=1) < 1e-4
        self.assertTrue(np.any(np.linalg.norm(uv[mask] - [.607734, .322364], axis=1) < 1e-5))
        self.assertGreater(pos[:, 2].max(), 156)
        self.assertEqual(len(ship.data(ship.parts[0]["indices"])), 3008 * 3)

    def test_city_alignment(self):
        island = Model("city/the_city.glb")
        points = island.positions()
        self.assertEqual(len(island.parts), 78)
        other = Model("city/the_city-3ds.glb").positions()
        np.testing.assert_allclose([points.min(0), points.max(0)], [other.min(0), other.max(0)],
                                   atol=.01)
        level = json.loads((OUT.parent / "data/city-collisions.json").read_bytes())
        boxes = [b for part in level["partitions"] for b in part["boxes"] if b["role"] == "solid"]

        def coverage(xyz):
            near = np.zeros(len(xyz), dtype=bool)
            for b in boxes:
                near |= ((xyz >= np.array(b["min"]) - 2) & (xyz <= np.array(b["max"]) + 2)).all(1)
            return near.mean()

        self.assertGreater(coverage(points + level["legacy"]["cityMeshTranslation"]), .85)
        self.assertLess(coverage(points), .25)

    def test_dragon_bind_pose(self):
        dragon = Model("dragon/dragon.glb")
        skin = dragon.doc["skins"][0]
        self.assertEqual(len(skin["joints"]), 50)
        matrices = {}

        def walk(index, parent):
            node = dragon.doc["nodes"][index]
            if "matrix" in node:
                local = np.array(node["matrix"]).reshape(4, 4).T
            else:
                local = np.eye(4)
                rot = Rotation.from_quat(node["rotation"]).as_matrix()
                local[:3, :3] = rot * node.get("scale", [1, 1, 1])
                local[:3, 3] = node.get("translation", [0, 0, 0])
            matrices[index] = parent @ local
            for child in node.get("children", []):
                walk(child, matrices[index])

        walk(skin["skeleton"], np.eye(4))
        inv = dragon.data(skin["inverseBindMatrices"]).reshape(-1, 4, 4)
        for i, j in enumerate(skin["joints"]):
            np.testing.assert_allclose(matrices[j] @ inv[i].T, np.eye(4), atol=3e-5)
        # Bind/inverse pairs can cancel even when both include a spurious
        # mesh-only translation. Check actual pivot locations as well.
        pivots = {dragon.doc["nodes"][j]["name"]: matrices[j][:3, 3] for j in skin["joints"]}
        np.testing.assert_allclose(pivots["Bone-jaw"], [-.08, 6.15, 20.37], atol=.01)
        np.testing.assert_allclose(pivots["Bone01"], [-17.56, -86.24, -74.59], atol=.01)
        for p in dragon.parts:
            weights = dragon.data(p["attributes"]["WEIGHTS_0"])
            np.testing.assert_allclose(weights.sum(1), 1, atol=1e-6)
            self.assertLess(dragon.data(p["attributes"]["JOINTS_0"]).max(), 50)
        clip = dragon.doc["animations"][0]
        self.assertEqual(clip["name"], "Anim-1")
        tracks = [s for s in clip["samplers"] if len(dragon.data(s["input"])) > 1]
        self.assertEqual(len(tracks), 150)
        for sampler in tracks:
            np.testing.assert_allclose(dragon.data(sampler["input"])[:, 0], np.arange(61) / 30)
            self.assertEqual(len(dragon.data(sampler["output"])), 61)


if __name__ == "__main__":
    unittest.main()
