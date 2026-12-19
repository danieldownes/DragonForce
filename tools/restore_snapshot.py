"""Export original source and asset layouts from the local Git history."""

import argparse
import csv
import hashlib
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
from datetime import datetime

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / "docs/history/files.csv"
SNAPSHOTS = ("editor-20", "editor-26", "editor", "cd", "final", "bin", "game")


def select(snapshot):
    with INDEX.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    primary = "final" if snapshot == "game" else snapshot
    entries = {r["snapshot_path"]: r for r in rows if r["snapshot"] == primary}
    if snapshot == "game":
        # Fill gaps in FINAL while keeping its newer release linker settings.
        for r in rows:
            if r["snapshot"] == "cd" and r["snapshot_path"].startswith("Sounds/"):
                entries.setdefault(r["snapshot_path"], r)
    if not entries:
        raise ValueError("Snapshot is missing from the archive index")
    return entries


def restore(snapshot, destination):
    entries = select(snapshot)
    # Read the recorded version of each file, including ones superseded on main.
    queries = []
    for name, row in entries.items():
        path = PurePosixPath(name)
        if (not name or path.is_absolute() or ".." in path.parts
                or any(ch in name for ch in ":\\\r\n")
                or ".git" in (p.lower() for p in path.parts)):
            raise ValueError(f"Invalid snapshot path {name!r}")
        commit, stored = row["commit"], row["repository_path"]
        if not re.fullmatch("[0-9a-f]{40}", commit) or "\n" in stored or "\r" in stored:
            raise ValueError("Invalid archive index entry")
        queries.append(f"{commit}:{stored}\n")
    if destination.exists():
        raise FileExistsError(f"Choose a new directory. {destination} already exists.")
    # A single batch keeps the export fast even on Windows.
    result = subprocess.run(
        ["git", "cat-file", "--batch"], cwd=ROOT, check=True,
        input="".join(queries).encode("utf-8"), stdout=subprocess.PIPE,
    )
    data = result.stdout
    offset = 0
    verified = []
    for name, row in entries.items():
        pos = data.index(b"\n", offset)
        header = data[offset:pos].split()
        if len(header) != 3 or header[1] != b"blob":
            raise RuntimeError(f"Missing Git blob for {name}. Use a full clone.")
        end = pos + 1 + int(header[2])
        blob = memoryview(data)[pos + 1:end]
        if hashlib.sha256(blob).hexdigest() != row["source_sha256"]:
            raise ValueError(f"Content verification failed for {name}")
        verified.append((name, blob, datetime.fromisoformat(row["recorded_time"])))
        offset = end + 1
    destination.mkdir(parents=True, exist_ok=False)
    for name, blob, recorded in verified:
        target = destination / name
        target.parent.mkdir(exist_ok=True, parents=True)
        with target.open("xb") as f:
            f.write(blob)
        os.utime(target, (target.stat().st_atime, recorded.timestamp()))
    print(f"Exported {len(verified)} verified files to {destination}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", choices=SNAPSHOTS)
    parser.add_argument("destination", nargs="?", type=Path, help="New output directory")
    args = parser.parse_args()
    restore(args.snapshot, args.destination or ROOT / "restored" / args.snapshot)
