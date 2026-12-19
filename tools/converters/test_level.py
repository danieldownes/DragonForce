"""Check the published JSON, including a byte-for-byte inverse conversion."""

import json
import math
from pathlib import Path
import struct
import tempfile
import unittest

if __package__:
    from . import convert_level as level
else:
    import convert_level as level


def repack(entry):
    """Reconstruct the DAT using the JSON coordinate convention."""
    if "segments" in entry:
        rows = entry["segments"]
        payload = b"".join(
            struct.pack("<fff", x, y, -z)
            for segment in rows
            for x, y, z in segment
        )
    else:
        rows = entry["boxes"]
        payload = bytearray()
        for box in rows:
            lo, hi = box["min"], box["max"]
            limits = [lo[0], hi[0], lo[1], hi[1], -hi[2], -lo[2]]
            if box["role"] == "invalid":
                limits = box["sourceLimits"]
            payload.extend(struct.pack("<6f", *limits))
    return struct.pack("<i", len(rows)) + payload


class PublishedLevel(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        def read(name):
            return json.loads((level.OUTPUT / name).read_text(encoding="utf-8"))

        cls.flights = read("flight-paths.json")
        cls.city = read("city-collisions.json")
        cls.drafts = read("editor-drafts.json")

    def test_reproducible(self):
        for name, document in level.convert().items():
            self.assertEqual(document["schemaVersion"], 1)
            self.assertEqual(document["coordinateSystem"]["sourceAxisScale"], [1, 1, -1])
            self.assertEqual(level.encode(document), (level.OUTPUT / name).read_bytes())

    def test_every_dat_round_trips(self):
        files = self.flights["paths"] + self.city["partitions"] + self.drafts["drafts"]
        self.assertCountEqual(
            [entry["source"] for entry in files],
            [p.relative_to(level.SOURCE).as_posix() for p in level.SOURCE.rglob("*.dat")],
        )
        for entry in files:
            with self.subTest(source=entry["source"]):
                self.assertEqual(repack(entry), (level.SOURCE / entry["source"]).read_bytes())

    def test_flight_paths(self):
        paths = self.flights["paths"]
        self.assertEqual([p["id"] for p in paths], ["curve1", "curve2", "curve3", "curve4"])
        self.assertEqual([len(p["segments"]) for p in paths], [7, 9, 9, 11])
        self.assertEqual(paths[0]["segments"][0][0],
                         [141.47276306152344, 52.564971923828125, -35.89051818847656])
        for path in paths:
            segments = path["segments"]
            self.assertTrue(all(len(s) == 4 for s in segments))
            for left, right in zip(segments, segments[1:]):
                self.assertLess(math.dist(left[3], right[0]), 1e-5)
            self.assertLess(math.dist(segments[-1][3], segments[0][0]), 1)

    def test_collision_roles_and_limits(self):
        groups = self.city["partitions"]
        self.assertEqual([g["id"] for g in groups], ["ryan", "mid", "flyThough", "other"])
        self.assertEqual([g["baseIndex"] for g in groups], [32, 38, 51, 0])
        self.assertEqual([len(g["boxes"]) for g in groups], [34, 39, 52, 16])
        self.assertEqual(self.city["legacy"]["sharedBridge"], {"partition": "ryan", "index": 14})
        self.assertEqual(self.city["legacy"]["cityMeshTranslation"], [-7, -10, -10])
        self.assertEqual(groups[0]["boxes"][0]["min"],
                         [-114.65345764160156, -14.54062271118164, -33.332393646240234])
        solids = 0
        outside = 0
        for group in groups:
            base = group["boxes"][group["baseIndex"]]
            for index, box in enumerate(group["boxes"]):
                if index == group["baseIndex"]:
                    self.assertEqual(box["role"], "partition")
                elif (group["id"], index) == ("mid", 17):
                    self.assertEqual(box["role"], "invalid")
                    self.assertEqual(struct.pack("<6f", *box["sourceLimits"]), b"!" + bytes(23))
                    continue
                else:
                    self.assertEqual(box["role"], "solid")
                    solids += 1
                    if any(box["min"][i] < base["min"][i] or box["max"][i] > base["max"][i]
                           for i in range(3)):
                        outside += 1
                self.assertTrue(all(a < b for a, b in zip(box["min"], box["max"])))
        self.assertEqual((solids, outside), (136, 18))

    def test_editor_copies(self):
        curve, buildings, ground = self.drafts["drafts"]
        self.assertEqual(curve["segments"], self.flights["paths"][0]["segments"])
        self.assertEqual(buildings["boxes"], self.city["partitions"][0]["boxes"][:31])
        self.assertEqual(ground["boxes"], self.city["partitions"][3]["boxes"][:4])


class InputValidation(unittest.TestCase):
    def test_reject_bad_files(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "corrupt.dat"
            for data in (
                b"",
                struct.pack("<i", -1),
                struct.pack("<i", 0),
                struct.pack("<i", 1) + bytes(23),
                struct.pack("<i", 1) + bytes(25),
                struct.pack("<i6f", 1, math.nan, 1, 2, 3, 4, 5),
                struct.pack("<i6f", 1, 0, 1, 2, 3, 4, math.inf),
            ):
                path.write_bytes(data)
                with self.subTest(data=data), self.assertRaises(ValueError):
                    level.boxes(path)
            path.write_bytes(struct.pack("<i", 1) + bytes(24))
            for index in (0, 1):
                with self.assertRaises(ValueError):
                    level.boxes(path, base_index=index)


if __name__ == "__main__":
    unittest.main()
