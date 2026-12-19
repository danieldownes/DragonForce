# Dragon Force history

## 19 December 2026 · [0.29.0](https://danieldownes.github.io/DragonForce/)

The first browser release includes Island City, Aurora Reach, the rebuilt Voyager and Draconian models, and the new launch station. The ship now collides with the surfaces of the city and valley structures. Vesper flies a tighter, slower pattern so pilots can line up manual shots between dodges. The [Play button](README.md) launches the game on GitHub Pages.

## 19 December 2026 · Vesper and the mountain pass

Aurora Reach now flies east automatically through a corridor of faceted peaks. Pan to dodge, lock the cannon independently and take down patrols for a better score. [Vesper](src/reach-boss.ts) dives in beyond Halo Citadel and fires increasingly frequent fireballs. Defeating the boss wins the mission even if a patrol got away. Lowered the engine volume on both levels.

## 19 December 2026 · Aurora Reach

Added [Aurora Reach](docs/migration/flight-controls.md#aurora-reach), a second island with five districts along a 5,200-unit river valley. Ten dragons patrol the new skyline. Each level has a separate high score table. Both missions now use a [sampled engine loop](assets/audio/README.md) and follow the last dragon as it falls until its death cry ends.

## 19 December 2026 · Intro and menus

Restored the [studio logo, title, launch, hyperspace and arrival](docs/migration/intro.md) with optional instant play. Added modern artwork alongside the 2004 originals, restored sound cues and credited the four students on screen. The menu includes controls, credits and a local table of the five fastest victories.

## 19 December 2026 · Island defence mission

Restored the [shoot-or-ram objective and fuel limit](docs/migration/flight-controls.md#mission-rules). Added the original cannon model, four recovered sound effects, falling dragons, a fuel gauge and a mission summary with separate shooting and ramming totals. The simulation runs at 60 updates per second. The playable countdown starts after the 75 fuel units spent on departure in the original game.

## 19 December 2026 · Three.js free flight

Added a [playable island fly-through](README.md#play-in-your-browser) with mouse steering, a level horizon and cockpit and chase views. The four animated dragons follow the recovered Bézier curves. Pilots can display the routes and track individual dragons. Scenery impacts damage the hull and send the ship towards clear space. See the [flight guide](docs/migration/flight-controls.md) for the controls and playtest notes.

## 19 December 2026 · Asset conversion

Converted the game meshes, development variants and reference samples to [standalone GLBs](docs/migration/models.md). Exported the four dragon paths, city collisions and editor drafts to [JSON](docs/migration/level-data.md). Added conversion tools, regression tests and a [mouse flight proposal](docs/migration/flight-controls.md).

## 19 December 2026 · Archive reconstruction

The local repository brings together the surviving game, editor, original assets and documentation. The [commit index](docs/history/commits.md) lists the recovered revisions. The [reconstruction notes](docs/history/reconstruction.md) explain how to compare backups and restore individual layouts.

## May 2004 · Version 0.28

The game combines spacecraft combat, four dragon paths, city collisions, a fuel limit and cockpit and external views. The game window dates the assignment to 5 May. The last recovered Visual C++ project file changes the release linker settings on 10 May.

## April 2004 · Bounding box and curve editor

The 20 and 26 April backups show changes to the Bézier path editor, dragon motion, city collision checks and bounding box translation. A later working copy loads the fourth dragon path and reads assets from the city and dragon directories.

## January 2004 · Early design

The [26 January meeting notes](docs/original/meeting-minutes.md) record the first ideas for the mission and menu. The [report](docs/original/project-report.md) describes how the team combined space combat and mythology.
