# Dragon Force

[![Play Dragon Force](docs/images/play.svg)](https://danieldownes.github.io/DragonForce/)

**[Start with Aurora Reach](https://danieldownes.github.io/DragonForce/?level=reach)** · [Flight controls](docs/migration/flight-controls.md) · [Release notes](CHANGELOG.md)

*Sheffield Hallam University · Games Programming · 2004 · Original version 0.28*

In the original game, a single spacecraft reaches an asteroid city under attack. The pilot must shoot or ram four dragons before fuel runs out, avoiding the towers and bridges along their flight paths.

## Play in your browser

**Choose a mission and beat the fuel clock.** Both missions start with 100% hull and 425 fuel, enough for about 2 minutes 22 seconds.

- **01 Island City** gives you free flight. Shoot or ram all four dragons on the original 2004 patrol routes.
- **02 Aurora Reach** takes you on a single forward run through five districts. Pan with the mouse or arrow keys, press **F** to lock the cannon and hold **Space** to fire. Ten patrolling dragons count towards your score. Defeat **Vesper**, the [fireball-throwing boss](docs/migration/flight-controls.md#aurora-reach), to win.

On the menu choose **Start mission** to watch Voyager launch or **Skip intro** to take control immediately. Press **Space** to skip at any point. Both routes start with the same fuel and dragon positions. Use a browser with WebGL 2 support.

Use **Classic art** to switch to the original 2004 screens. Sound starts on. Use **M** to mute or unmute. The [engine loop](assets/audio/README.md) changes pitch and volume with flight speed. **High scores** keeps your five best victories per level in this browser. Aurora Reach ranks patrol kills first, then time and hull. See [the intro and menu guide](docs/migration/intro.md) for the original sequence, artwork and credits.

On **Island City**, steer with the mouse and hold **W** to fly. Drag to steer if the browser leaves the pointer visible. Release thrust to hover or press **S** to brake.

Press **F** to track a dragon and **P** to reveal the routes. Click or hold **Space** to fire. The sight turns amber when a shot looks likely to connect. You can also fly straight into a dragon without losing hull. Buildings and the ground still cause damage. **R** levels the ship on Island City or recentres it on Aurora Reach, **Home** restarts the mission and **Esc** pauses. Open **Controls** with **K** to change keys and sensitivity.

## Run locally

Use Node.js 24 and pnpm 11. From the repository root, run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite. Append `?level=reach` to preselect Aurora Reach. The [flight guide](docs/migration/flight-controls.md) explains both missions.

`pnpm test` runs the simulation tests, including a full run on each level. `pnpm run build` checks types and creates the static game in `dist/`. Use `pnpm preview` to test that build over HTTP. The [Pages workflow](.github/workflows/pages.yml) tests pushes to `main` and publishes only `dist/` after a successful build. All fonts and game assets are served locally.

## Original game

[Review the commits](docs/history/commits.md) · [Read the original report](docs/original/project-report.md) · [Explore the team credits](docs/history/team.md) · [Restore a snapshot](docs/history/reconstruction.md#restoring-a-directory-layout)

## Converted assets

The [GLB model guide](docs/migration/models.md) shows the converted city, spacecraft and dragon and links to all ten game models. The [level data guide](docs/migration/level-data.md) covers flight paths, collision boxes and placement.

![Dragon Force title artwork from the project report](docs/images/title.png)

## The student team

**Adrian Ashley, Daniel Downes, Jonathan Haynes and Javid Mahdavi** created the game at Sheffield Hallam University. They shared programming and story development. The [team notes](docs/history/team.md) record the roles shown in the game credits and explain the different spellings in the original files.

## Explore the archive

| Start here | What to look for |
| --- | --- |
| [Game source](legacy/game/Meshes%20and%20Matrices.cpp) | The Direct3D 9 game loop, camera views, keyboard controls, mission and end screens |
| [Editor source](legacy/editor/Test4.cpp) | The tool used to position collision boxes and adjust Bézier control points |
| [Editor notes](docs/original/development-tool.md) | Screenshots of all four city partitions and a handwritten derivation of the dragon’s banking angle |
| [Models](assets/original/models/) and [textures](assets/original/textures/) | The city, spacecraft, dragon, space station and supporting scenes |
| [Flight paths](assets/original/data/dragon/) and [city bounds](assets/original/data/city/) | Four paths containing 36 Bézier segments and four partitions containing 141 bounding boxes |
| [Artwork](assets/original/artwork/) and [sounds](assets/original/sounds/) | Title art, cockpit, alternate win screens and the recovered dragon roar |
| [External sources](third-party/README.md) | Original notices and attribution, sample projects and material to check before redistribution |

## Review the reconstruction

The [commit index](docs/history/commits.md) groups the recovered history by source, documents, assets and external files. The [file index](docs/history/files.csv) maps each input to its Git commit and SHA-256. All reconstructed commits use Daniel Downes as the archive author. Some clocks in the original files were inconsistent. The [reconstruction notes](docs/history/reconstruction.md) explain the timestamps and the limits of the evidence.

```sh
git log --reverse --format="%h %ai %s" -- legacy docs/original
git diff --stat editor-2004-04-20 editor-2004-04-26 -- legacy/editor
git show eabbb4da
```

The first command follows source and documentation history. The second lists changes between the two editor milestones. The third shows a small physics fix that changed how the editor translates a bounding box.

The `v0.28-legacy` tag marks the reconstructed archive. To inspect the original folder layout, [export the game or an editor snapshot](docs/history/reconstruction.md#restoring-a-directory-layout). The original C++ and assets are preserved separately from the Three.js prototype.

## Original documents

- [Meeting minutes](docs/original/meeting-minutes.md), [project report](docs/original/project-report.md) and [gameplay guide](docs/original/project-report.md#actual-game-play-guide)
- [Spacecraft development](docs/original/spacecraft-development.md), [bounding box and curve editor](docs/original/development-tool.md) and [CD label](docs/original/cd-label.md)
- Class documentation for the [Bézier curve](docs/original/classes/bezier.md), [linked path](docs/original/classes/curve-path.md), [dragon](docs/original/classes/dragon.md), [bounding box](docs/original/classes/bounding-box.md) and [city](docs/original/classes/city.md)
- [Class template](docs/original/classes/template.md) and [end of module questionnaire](docs/original/questionnaire.md)

See the [project timeline](CHANGELOG.md) for a short account of development.
