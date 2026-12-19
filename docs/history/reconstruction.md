# How the history was reconstructed

The surviving project folder contained 604 files and seven ZIP archives. No Git metadata survived there. This history records the revisions that could be recovered from those files. It cannot establish the date of every edit, the sequence of changes between backups or who made a particular change.

[Browse the commits](commits.md) · [Inspect the file index](files.csv) · [Meet the team](team.md)

## Reading the dates

The first 133 commits use recorded project times. Another 162 commits import external or unattributed material on 19 December 2026. Each source revision has its own commit. Each Markdown conversion brings in any embedded images that have not appeared before. The following commits describe and verify the archive.

- The importer compared SHA-256 hashes at each destination. Identical copies map to one revision. Separate paths remain where the game and editor each require their own copy.
- When a ZIP and a loose file supplied the same revision, the ZIP **entry** time took priority. Otherwise the preference was FINAL, the loose editor, the CD, BIN and then other loose copies. The first index row for a commit identifies the chosen source. Times were sorted to the second, with paths breaking ties.
- Matching files sometimes differ by 14 hours between a ZIP and the loose editor, or one hour between the CD and FINAL. Git stores each recorded wall time with the import computer’s `+07:00` offset. The original ZIPs have no timezone field. The offset preserves the displayed time and makes no claim about the students’ location.
- Several project-specific files carry 1 January 2003 timestamps. These include the spacecraft report, spacecraft models and the project edit to `Mesh.cpp`. The report places group formation around Christmas before the 2004 assignment. Treat those January dates as uncertain clock readings.
- External imports use one-second intervals on the import date for a stable order. The index preserves the older timestamps and describes uncertain classifications. Source notices, report credits and project-specific changes informed the decisions. See [external sources](../../third-party/README.md).
- All commits use Daniel Downes `<dd@danieldownes.co.uk>` as author and committer. The original game credits [four students](team.md). The commit messages describe the recovered contents and were written during reconstruction.

## What survived

| Source | Recovered changes |
| --- | --- |
| `2004-04-20 bound and curve editor.zip` | First editor source, city partitions, working curve data and models |
| `2004-04-26 bound and curve editor.zip` | Five changed code files, new flight data and a changed underground texture |
| Loose editor folder | Later `Test4.cpp` and `ddTheCity.h`, including the fourth flight path and a corrected bridge index |
| CD and FINAL | 31 identical source or project files and two versions of `Meshes and Matrices.dsp`. The later version changes release linking. |
| BIN | A different victory screen, preserved in [artwork/bin](../../assets/original/artwork/bin/). It also corroborates the three audio files missing from FINAL. |
| `DragonForce_040504 docs.zip` | Earlier report, followed by the loose copy with Daniel’s editor notes. Both use [one Markdown path](../original/project-report.md). |
| `GAMES_ImagesForReport.zip` | Spacecraft modelling notes, [Patrol.bmp](../images/Patrol.bmp) and [spacecraft1.png](../images/spacecraft1.png) |
| `ExampleFromBook_MENU-HIGHSCORE.zip` | [Reference project](../../third-party/examples/menu-highscore/) with source, images and sounds |
| `BetterEndScreens.zip` | Both bitmaps match FINAL. Their archive timestamps are recorded. |
| `DragonForce_V0.28.zip` | Compiled executable only. No source changes were available. |
| `_backups` and loose city files | Five distinct 3ds Max scenes under [one model path](../../assets/original/models/city/the_city.max) |

The editor and game evolved separately. Compare [the editor dragon](../../legacy/editor/dragon/ddDragon.h) with [the game dragon](../../legacy/game/dragon/ddDragon.h) to see the changes to speed, sound and defeat counting. Shared game data lives under [assets/original](../../assets/original/). Older aliases such as `d12.X` and different capitalisations of `undrgrd.bmp` survive in the index.

## Comparing revisions

The two editor tags mark the last dated project revision for each backup. They let you compare the student code directly. External dependencies appear later in Git, so the earlier tag trees omit them. The export command below reconstructs the archived directory layouts with those dependencies included.

```sh
git diff editor-2004-04-20 editor-2004-04-26 -- legacy/editor
git log --reverse --format="%h %ai %s" -- legacy/editor/Test4.cpp
git diff 6730dc11 2938a872 -- docs/original/project-report.md
git diff bd3a4db6 78479748 -- "legacy/game/Meshes and Matrices.dsp"
git log --oneline -- assets/original/models/city/the_city.max
```

## Restoring a directory layout

The checkout groups files by type for browsing. The Windows projects expect textures, models, sounds and data at specific relative paths. From the root of a full clone, use Git and Python 3.9 or newer to export a new folder. The [exporter](../../tools/restore_snapshot.py) uses the standard library, verifies each Git blob against the source SHA-256, restores local modification times and refuses to overwrite an existing destination.

```sh
python tools/restore_snapshot.py game
python tools/restore_snapshot.py editor-20
python tools/restore_snapshot.py editor-26
```

| Argument | Files | Output under `restored/` |
| --- | ---: | --- |
| `game` | 148 | FINAL with `Sounds/dragon_raw1.wav`, `dragon_raw2.wav` and `intro.wav` recovered from the CD |
| `final` | 145 | FINAL as found, including the later release linker configuration |
| `cd` | 148 | CD source copy with its earlier project file |
| `bin` | 113 | Distributed assets only |
| `editor` | 54 | Last loose editor copy |
| `editor-20` | 49 | Editor from the 20 April ZIP |
| `editor-26` | 55 | Editor from the 26 April ZIP |

An optional second argument selects a different new directory. These exports cover archived source, project files and assets. Compiled programs, IDE state and temporary files are excluded. The exports were checked against the inputs. No Visual C++ build or gameplay test was performed.

## Documents and exclusions

The Markdown files preserve the original wording, including spelling variants. The conversion reflows text and tables, removes page numbering and represents the CD label with text and separate illustrations. The two report revisions share stable image links. The original Word files remain in the untouched archive.

The index contains 684 source records. Paths are relative to `_Game Project`, with `!/` separating an archive from a member. For Markdown rows, `source_sha256` is the original document hash and `stored_sha256` is the converted text hash. For raw files the hashes match.

The repository excludes duplicate distributions, ZIP containers, generated build files, executable files, IDE caches, transfer logs, Word lock files, an unrelated comic and three assessment scans. The scans contain marking information and the cover includes signatures. They remain in the original folder.
