# External sources and attribution

This local archive preserves the original notices. The team used example code, adapted models and collected audio from several sources. Check the original terms before publishing the repository or reusing this material. Some sources and permissions remain unidentified.

## Code

| Files | Evidence |
| --- | --- |
| `d3dfile`, `d3dfont`, `d3dutil`, `dmutil`, `dsutil` and `dxutil` in [game](../legacy/game/) and [editor](../legacy/editor/) | Microsoft copyright headers. The game and editor have different versions of `d3dfont.cpp`. The game comments out a block of render state code. |
| [Editor camera](../legacy/editor/camera.h) | The header and implementation credit Frank Luna. The [game camera](../legacy/game/Camera.cpp) uses related code with game-specific changes. |
| [Game mesh loader](../legacy/game/Mesh.cpp) | The [report](../docs/original/project-report.md#realising-the-idea) credits Pascale’s CMesh class. The file records a project edit adding directory support. |
| `Base.*`, `Panel.*` and `rocket.h` | Older support code of uncertain origin. The first two pairs are absent from the final project file. The particle header accompanies the later `rocket.cpp`. |
| [Menu and high score example](examples/menu-highscore/Main.cpp) | Ian Parberry, 2000. This is the separate example from `ExampleFromBook_MENU-HIGHSCORE.zip`. |
| [Skeletal animation example](examples/Chap04/README.md) | A Chapter 4 example preserved with its data. It includes a reference to `Direct3D.h` that the example folder does not supply. |

## Artwork and audio

- The [report’s modelling section](../docs/original/project-report.md#models) describes the spacecraft and city as student work. The team obtained the dragon externally and changed its textures. The [model](../assets/original/models/dragon/) and [skins](../assets/original/textures/dragon/) retain those changes. The original creator is unidentified.
- Six [sample meshes](../assets/original/models/xFiles/) carry embedded Viewpoint Datalabs International notices referring to a Microsoft DirectX agreement. They are `space station 5.x`, `space station 7.x`, `spaceship 13.x`, `spaceship 5.x`, `spaceship 8.x` and `star sail.x`.
- In the [sound files](../assets/original/sounds/), `e1.wav` credits Aaron R. Swindle. The metadata in `LAN1SHUT.wav` credits Mike Hambly and says the FS16 pack must stay intact. The metadata in `starsng.wav` records 26 October 1997.
- Some textures, skybox images, sounds and illustrations in the original report have no clear author credit. The [file index](../docs/history/files.csv) identifies the source and import treatment for each archived file. A project date alone does not establish ownership.
