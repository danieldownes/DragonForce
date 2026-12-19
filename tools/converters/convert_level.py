"""Convert the v0.28 DirectX level files to right-handed, Y-up JSON."""

import argparse
import json
import math
from pathlib import Path
import struct


ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "assets/original/data"
OUTPUT = ROOT / "assets/converted/data"
COUNT = struct.Struct("<i")
CURVE = struct.Struct("<12f")
BOX = struct.Struct("<6f")

# File order and broad-phase indices from ddTheCity::Init and LoadBoundingBoxes.
PARTITIONS = (("ryan", 32), ("mid", 38), ("flyThough", 51), ("other", 0))
METADATA = {
    "schemaVersion": 1,
    "coordinateSystem": {
        "handedness": "right",
        "up": "+Y",
        "units": "game units",
        "sourceAxisScale": [1, 1, -1],
    },
}


def records(path, record):
    """Read the signed count and exactly that many Windows little-endian records."""
    data = path.read_bytes()
    if len(data) < COUNT.size:
        raise ValueError(f"{path}: missing record count")
    count, = COUNT.unpack_from(data)
    if count <= 0 or len(data) != COUNT.size + count * record.size:
        raise ValueError(f"{path}: count {count} conflicts with file size {len(data)}")
    for index, row in enumerate(record.iter_unpack(data[COUNT.size:])):
        if not all(math.isfinite(value) for value in row):
            raise ValueError(f"{path}: non-finite number at record {index}")
        yield row


def segments(path):
    # Each record holds all four control points, including both endpoints.
    return [
        [[row[i], row[i + 1], -row[i + 2]] for i in range(0, 12, 3)]
        for row in records(path, CURVE)
    ]


def boxes(path, base_index=None):
    result = []
    for index, row in enumerate(records(path, BOX)):
        x0, x1, y0, y1, z0, z1 = row
        box = {
            "role": "partition" if index == base_index else "solid",
            "min": [x0, y0, -z1],
            "max": [x1, y1, -z0],
        }
        if not (x0 < x1 and y0 < y1 and z0 < z1):
            # midBounds.dat[17] has a reversed subnormal X range and zero Y/Z
            # extent. Preserve its exact source record without inventing a solid.
            if index == base_index:
                raise ValueError(f"{path}: invalid partition bounds at {index}")
            box["role"] = "invalid"
            box["sourceLimits"] = list(row)
            lo, hi = box["min"], box["max"]
            box["min"] = list(map(min, lo, hi))
            box["max"] = list(map(max, lo, hi))
        result.append(box)
    if base_index is not None and not 0 <= base_index < len(result):
        raise ValueError(f"{path}: missing partition bounds at {base_index}")
    return result


def convert(source=SOURCE):
    paths = []
    for i in range(1, 5):
        name = f"dragon/curve{i}.dat"
        paths.append({"id": f"curve{i}", "source": name, "segments": segments(source / name)})

    partitions = []
    for key, base_index in PARTITIONS:
        name = f"city/{key}Bounds.dat"
        partitions.append({
            "id": key,
            "source": name,
            "baseIndex": base_index,
            "boxes": boxes(source / name, base_index),
        })

    # The editor could write either record type to the same filename. Use the
    # known layouts of these working copies and keep them out of the mission.
    drafts = []
    for name, kind, base_index in (
        ("editor/curves.dat", "segments", None),
        ("editor/Copy of curves.dat", "boxes", None),
        ("editor/otherBounds (unfinnished).dat", "boxes", 0),
    ):
        if kind == "segments":
            values = segments(source / name)
        else:
            values = boxes(source / name, base_index)
        drafts.append({"source": name, kind: values})

    return {
        "flight-paths.json": {
            **METADATA,
            "curveType": "cubic-bezier",
            "loop": True,
            "legacy": {
                "parameterStepPerUpdate": 0.005,
                "lookAheadParameters": [0.05, 0.1],
                "dragonScale": 0.03,
                "localOffsetBeforeScale": [0, 0, -3],
            },
            "paths": paths,
        },
        "city-collisions.json": {
            **METADATA,
            "legacy": {
                "cityMeshTranslation": [-7, -10, -10],
                "groundPartition": "other",
                "buildingOrder": ["ryan", "mid", "flyThough"],
                "sharedBridge": {"partition": "ryan", "index": 14},
                "actorHalfExtents": {
                    "player": [2, 2, 2],
                    "missile": [1, 1, 1],
                    "dragon": [7, 7, 7],
                    "fallingDragon": [1, 1, 1],
                },
            },
            "partitions": partitions,
        },
        "editor-drafts.json": {**METADATA, "drafts": drafts},
    }


def encode(document):
    return (json.dumps(document, indent=2, allow_nan=False) + "\n").encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    parser.add_argument("--check", action="store_true", help="Check outputs without writing")
    args = parser.parse_args()
    for name, document in convert().items():
        target = args.output / name
        data = encode(document)
        if args.check:
            if not target.is_file() or target.read_bytes() != data:
                parser.exit(1, f"Missing or outdated: {target}\n")
            print(f"Verified {target}")
        else:
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes(data)
            print(f"Wrote {target}")


if __name__ == "__main__":
    main()
