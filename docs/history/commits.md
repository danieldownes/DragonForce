# Recovered commit history

Each hash identifies a file revision on `main`. The links open the current files. Run `git show eabbb4da` in the repository to see how all six bounding box translations changed, or substitute another hash from this list.

The 295 imports below are grouped for review. Use `git log --reverse --format="%h %ai %s"` for the full sequence, including the new archive documentation. See [reconstruction notes](reconstruction.md) for clock discrepancies and [file origins](files.csv) for every contributing copy.

## Game and editor source

| Commit | Date and time | File | Change |
| --- | --- | --- | --- |
| `bdd1074d` | 2003-01-01 16:20:24 | [game/Mesh.cpp](../../legacy/game/Mesh.cpp) | Load meshes from asset directories |
| `97f3af1b` | 2003-12-12 23:18:20 | [game/Meshes and Matrices.dsw](../../legacy/game/Meshes%20and%20Matrices.dsw) | Add file |
| `634f4ab5` | 2004-03-04 18:23:54 | [editor/Test 4.dsw](../../legacy/editor/Test%204.dsw) | Add file |
| `96c11171` | 2004-03-06 19:25:14 | [editor/ddLine.h](../../legacy/editor/ddLine.h) | Add file |
| `a9c1b07a` | 2004-03-29 20:14:50 | [editor/ddCurves.h](../../legacy/editor/ddCurves.h) | Define Bézier curves and linked flight paths |
| `a23e8b14` | 2004-04-13 19:52:06 | [editor/XMeshClass.h](../../legacy/editor/XMeshClass.h) | Add file |
| `0f1e9138` | 2004-04-19 22:28:28 | [editor/ddPhysics.h](../../legacy/editor/ddPhysics.h) | Define bounding box and velocity operations |
| `724db839` | 2004-04-20 19:13:54 | [editor/Test4.cpp](../../legacy/editor/Test4.cpp) | Recover the bounding box and curve editor |
| `353c435a` | 2004-04-20 19:16:10 | [editor/city/ddTheCity.h](../../legacy/editor/city/ddTheCity.h) | Load city bounds and test building collisions |
| `bbfe8315` | 2004-04-20 19:16:42 | [editor/dragon/ddDragon.h](../../legacy/editor/dragon/ddDragon.h) | Introduce the editor dragon class |
| `31b0512f` | 2004-04-20 19:23:56 | [editor/Test 4.dsp](../../legacy/editor/Test%204.dsp) | Add file |
| `f6061c56` | 2004-04-22 16:53:20 | [editor/ddCurves.h](../../legacy/editor/ddCurves.h) | Remove the commented math include from ddCurves.h |
| `eabbb4da` | 2004-04-22 21:17:48 | [editor/ddPhysics.h](../../legacy/editor/ddPhysics.h) | Accumulate translations on all six box limits |
| `cd2c2c05` | 2004-04-23 06:53:20 | [game/ddCurves.h](../../legacy/game/ddCurves.h) | Add file |
| `42dc3d3f` | 2004-04-23 11:17:48 | [game/ddPhysics.h](../../legacy/game/ddPhysics.h) | Add file |
| `6506c232` | 2004-04-26 12:19:36 | [editor/Test4.cpp](../../legacy/editor/Test4.cpp) | Load and save Bézier control points and preview dragons |
| `08592776` | 2004-04-26 12:32:16 | [editor/city/ddTheCity.h](../../legacy/editor/city/ddTheCity.h) | Check the long bridge across all city partitions |
| `69a6937b` | 2004-04-26 12:41:18 | [editor/dragon/ddDragon.h](../../legacy/editor/dragon/ddDragon.h) | Follow flight paths and handle dragon collisions and falls |
| `4664eb30` | 2004-04-27 07:43:56 | [game/Mesh.h](../../legacy/game/Mesh.h) | Add file |
| `5f5df9d1` | 2004-04-27 11:20:10 | [editor/city/ddTheCity.h](../../legacy/editor/city/ddTheCity.h) | Adjust the bridge index and read bounds from the city folder |
| `00b20c63` | 2004-04-27 12:49:44 | [game/Camera.h](../../legacy/game/Camera.h) | Add file |
| `09220953` | 2004-04-27 12:50:02 | [game/Camera.cpp](../../legacy/game/Camera.cpp) | Add file |
| `bd3a4db6` | 2004-04-27 14:03:06 | [game/Meshes and Matrices.dsp](../../legacy/game/Meshes%20and%20Matrices.dsp) | Recover the Visual C++ project from the CD copy |
| `5b14d2e1` | 2004-05-04 10:16:36 | [game/dragon/ddDragon.h](../../legacy/game/dragon/ddDragon.h) | Adapt dragon flight speed, sound and defeat counting for the game |
| `746358e0` | 2004-05-04 14:07:58 | [game/Spacecraft/cPlayer.h](../../legacy/game/Spacecraft/cPlayer.h) | Track spacecraft health and react to building collisions |
| `9a996d3f` | 2004-05-04 15:03:02 | [game/SoundDX9.h](../../legacy/game/SoundDX9.h) | Add file |
| `de81dd6e` | 2004-05-05 03:22:36 | [game/city/ddTheCity.h](../../legacy/game/city/ddTheCity.h) | Apply city translation and mip filtering in the game |
| `ab754017` | 2004-05-05 04:54:04 | [game/rocket.cpp](../../legacy/game/rocket.cpp) | Add file |
| `98c8df27` | 2004-05-05 04:54:12 | [game/SoundDX9.cpp](../../legacy/game/SoundDX9.cpp) | Configure music and sound effects for the mission |
| `da8b6b82` | 2004-05-05 09:02:16 | [game/Meshes and Matrices.cpp](../../legacy/game/Meshes%20and%20Matrices.cpp) | Recover the v0.28 game loop, flight controls and combat |
| `cad4eddd` | 2004-05-05 13:03:44 | [editor/Test4.cpp](../../legacy/editor/Test4.cpp) | Use the fourth flight path and load the dragon from its folder |
| `78479748` | 2004-05-10 03:11:24 | [game/Meshes and Matrices.dsp](../../legacy/game/Meshes%20and%20Matrices.dsp) | Link DirectX libraries in the release configuration |

## Project documents

| Commit | Date and time | File | Change |
| --- | --- | --- | --- |
| `04e4d371` | 2003-01-01 01:21:40 | [spacecraft-development.md](../../docs/original/spacecraft-development.md) | Document the modelling and texturing of the spacecraft |
| `49b83e61` | 2004-02-01 08:07:24 | [meeting-minutes.md](../../docs/original/meeting-minutes.md) | Record the January game design meeting |
| `06e4fe25` | 2004-04-30 09:59:14 | [classes/template.md](../../docs/original/classes/template.md) | Record class details for CMainGame |
| `396b40e8` | 2004-04-30 10:12:02 | [classes/bezier.md](../../docs/original/classes/bezier.md) | Record class details for ddCrv4pBezier3 |
| `386936a6` | 2004-04-30 10:24:20 | [classes/bounding-box.md](../../docs/original/classes/bounding-box.md) | Record class details for ddPysBoundBox3 |
| `c41afc45` | 2004-04-30 10:34:38 | [classes/city.md](../../docs/original/classes/city.md) | Record class details for ddTheCity |
| `7f001c33` | 2004-04-30 10:36:56 | [classes/dragon.md](../../docs/original/classes/dragon.md) | Record class details for ddDragon |
| `7428070e` | 2004-04-30 11:02:16 | [classes/curve-path.md](../../docs/original/classes/curve-path.md) | Record class details for ddCrvPath and ddCrvPathLink |
| `6730dc11` | 2004-05-04 23:21:52 | [project-report.md](../../docs/original/project-report.md) | Recover the original project report from the ZIP |
| `a5e26e54` | 2004-05-05 13:45:22 | [development-tool.md](../../docs/original/development-tool.md) | Explain the curve and bounding box editor |
| `2938a872` | 2004-05-05 14:13:54 | [project-report.md](../../docs/original/project-report.md) | Expand the report with flight path and collision editor notes |
| `05622e9c` | 2004-05-05 15:46:54 | [cd-label.md](../../docs/original/cd-label.md) | Preserve CD label text and artwork |
| `4f210c49` | 2004-05-06 07:01:18 | [questionnaire.md](../../docs/original/questionnaire.md) | Preserve the end of module questionnaire |

## Artwork, models, sounds and data

<details>
<summary>Show 88 commits</summary>

| Commit | Date and time | File | Change |
| --- | --- | --- | --- |
| `255c844e` | 2003-01-01 01:02:20 | [docs/images/Patrol.bmp](../../docs/images/Patrol.bmp) | Add images/Patrol.bmp |
| `fc0eb6a3` | 2003-01-01 01:12:56 | [docs/images/spacecraft1.png](../../docs/images/spacecraft1.png) | Add images/spacecraft1.png |
| `9ee13357` | 2003-01-01 14:08:30 | [textures/Spacecraft/Model/spacecra.jpg](../../assets/original/textures/Spacecraft/Model/spacecra.jpg) | Add file |
| `9806e968` | 2003-01-01 14:08:30 | [textures/spacecra.jpg](../../assets/original/textures/spacecra.jpg) | Add file |
| `b02a8213` | 2003-01-01 14:08:32 | [models/Spacecraft/Model/sc20.x](../../assets/original/models/Spacecraft/Model/sc20.x) | Add file |
| `46e8eedf` | 2003-01-01 14:08:32 | [models/sc20.x](../../assets/original/models/sc20.x) | Add file |
| `6ef40e4c` | 2003-01-01 15:03:56 | [models/_hspace.X](../../assets/original/models/_hspace.X) | Add file |
| `60009075` | 2003-01-01 15:47:08 | [models/__hspace.X](../../assets/original/models/__hspace.X) | Add file |
| `937743bb` | 2003-01-01 16:03:58 | [models/hspace.X](../../assets/original/models/hspace.X) | Add file |
| `b84c99c7` | 2003-01-01 16:03:58 | [textures/hspace.jpg](../../assets/original/textures/hspace.jpg) | Add file |
| `5d130ea7` | 2003-01-01 16:31:42 | [models/hspace2.X](../../assets/original/models/hspace2.X) | Add file |
| `b640f380` | 2003-01-01 17:18:52 | [models/_sc20.X](../../assets/original/models/_sc20.X) | Add file |
| `d16216ed` | 2003-01-01 17:45:42 | [models/scPatrol.uvw](../../assets/original/models/scPatrol.uvw) | Add file |
| `ac3cee56` | 2003-01-01 17:46:20 | [textures/scpatrol.jpg](../../assets/original/textures/scpatrol.jpg) | Add file |
| `23271d78` | 2003-01-01 17:46:22 | [models/scPatrol.x](../../assets/original/models/scPatrol.x) | Add file |
| `78f6207b` | 2003-01-01 17:50:18 | [models/__sc20.X](../../assets/original/models/__sc20.X) | Add file |
| `929bd439` | 2003-01-01 18:03:56 | [textures/rocket1.jpg](../../assets/original/textures/rocket1.jpg) | Add file |
| `442b8f91` | 2003-01-01 19:28:34 | [models/Spacecraft/Engine/RocketMotor.uvw](../../assets/original/models/Spacecraft/Engine/RocketMotor.uvw) | Add file |
| `22371346` | 2003-01-01 19:44:52 | [textures/Spacecraft/Engine/rocket1.jpg](../../assets/original/textures/Spacecraft/Engine/rocket1.jpg) | Add file |
| `f697be0b` | 2003-01-01 20:04:10 | [models/Spacecraft/Engine/RocketMotor.x](../../assets/original/models/Spacecraft/Engine/RocketMotor.x) | Add file |
| `af68191f` | 2003-01-01 20:07:24 | [textures/spacecra.png](../../assets/original/textures/spacecra.png) | Add file |
| `56e0538a` | 2003-01-01 21:00:18 | [artwork/DragonSoftware.bmp](../../assets/original/artwork/DragonSoftware.bmp) | Add file |
| `e5a3846e` | 2003-01-01 21:40:10 | [models/LaserBlast.uvw](../../assets/original/models/LaserBlast.uvw) | Add file |
| `03084bb6` | 2003-01-01 21:40:10 | [models/Spacecraft/Missile/LaserBlast.uvw](../../assets/original/models/Spacecraft/Missile/LaserBlast.uvw) | Add file |
| `f9beb34c` | 2003-01-01 21:41:00 | [models/LaserBlast.X](../../assets/original/models/LaserBlast.X) | Add file |
| `5bd05d09` | 2003-01-01 21:41:00 | [models/Spacecraft/Missile/LaserBlast.X](../../assets/original/models/Spacecraft/Missile/LaserBlast.X) | Add file |
| `36e81bdc` | 2003-01-01 21:41:00 | [textures/LaserBlast.jpg](../../assets/original/textures/LaserBlast.jpg) | Add file |
| `c32f6cda` | 2003-01-01 21:41:00 | [textures/Spacecraft/Missile/LaserBlast.jpg](../../assets/original/textures/Spacecraft/Missile/LaserBlast.jpg) | Add file |
| `902ee074` | 2003-01-01 22:23:42 | [models/Spacecraft/Model/sc20.uvw](../../assets/original/models/Spacecraft/Model/sc20.uvw) | Add file |
| `fbb109c0` | 2003-01-01 22:23:42 | [models/sc20.uvw](../../assets/original/models/sc20.uvw) | Add file |
| `8e857cf7` | 2003-01-01 23:11:02 | [models/SupplyRepair.X](../../assets/original/models/SupplyRepair.X) | Add file |
| `ef056f5f` | 2003-01-01 23:46:30 | [textures/metal02.png](../../assets/original/textures/metal02.png) | Add file |
| `d8ee6e9f` | 2004-01-12 01:35:46 | [models/spacecraft16.x](../../assets/original/models/spacecraft16.x) | Add file |
| `3f2cf747` | 2004-03-02 21:34:30 | [textures/city/SmlTowr2.bmp](../../assets/original/textures/city/SmlTowr2.bmp) | Add file |
| `104e3602` | 2004-03-07 00:29:06 | [textures/city/SmlTowr1.bmp](../../assets/original/textures/city/SmlTowr1.bmp) | Add file |
| `56f4e0e3` | 2004-03-21 16:17:42 | [textures/city/cluster_.bmp](../../assets/original/textures/city/cluster_.bmp) | Add file |
| `64b9ae67` | 2004-03-21 16:17:42 | [textures/city/tall.bmp](../../assets/original/textures/city/tall.bmp) | Add file |
| `44a17440` | 2004-03-21 16:17:42 | [textures/cluster_.bmp](../../assets/original/textures/cluster_.bmp) | Add file |
| `8ef38c2b` | 2004-03-21 22:15:50 | [models/arrow.X](../../assets/original/models/arrow.X) | Add file |
| `09a9bb76` | 2004-03-22 06:17:42 | [textures/tall.bmp](../../assets/original/textures/tall.bmp) | Add file |
| `28962dc0` | 2004-03-29 11:45:18 | [models/city.x](../../assets/original/models/city.x) | Add file |
| `7dd18b84` | 2004-04-01 17:25:56 | [textures/city/rustBrid.bmp](../../assets/original/textures/city/rustBrid.bmp) | Add file |
| `40a59c3c` | 2004-04-01 19:13:04 | [textures/city/ruin2.bmp](../../assets/original/textures/city/ruin2.bmp) | Add file |
| `2451becc` | 2004-04-03 13:15:54 | [textures/city/flyt1.bmp](../../assets/original/textures/city/flyt1.bmp) | Add file |
| `a6f223d8` | 2004-04-04 04:46:24 | [models/stationv4.x](../../assets/original/models/stationv4.x) | Add file |
| `ea53464e` | 2004-04-04 04:57:06 | [textures/metal02.bmp](../../assets/original/textures/metal02.bmp) | Add file |
| `ea91062a` | 2004-04-04 13:06:24 | [textures/city/graywin.bmp](../../assets/original/textures/city/graywin.bmp) | Add file |
| `7455e0c6` | 2004-04-04 13:06:24 | [textures/city/ryan.bmp](../../assets/original/textures/city/ryan.bmp) | Preserve the editor building texture |
| `6e142bb4` | 2004-04-04 16:25:10 | [models/city/citytest4.x](../../assets/original/models/city/citytest4.x) | Add file |
| `7db72a03` | 2004-04-05 06:16:02 | [models/city/the_city.max](../../assets/original/models/city/the_city.max) | Recover the earliest city scene |
| `9052d24e` | 2004-04-16 05:49:20 | [models/city/the_city.max](../../assets/original/models/city/the_city.max) | Recover the next city scene from the project root |
| `c10ac7ba` | 2004-04-16 06:19:34 | [models/city/the_city.max](../../assets/original/models/city/the_city.max) | Preserve the 15 April city model |
| `d72486e8` | 2004-04-16 07:05:40 | [models/city/the_city.max](../../assets/original/models/city/the_city.max) | Preserve the 16:33 revision of the 15 April city model |
| `3b9d4ddd` | 2004-04-16 09:33:20 | [data/editor/Copy of curves.dat](../../assets/original/data/editor/Copy%20of%20curves.dat) | Add file |
| `635b5006` | 2004-04-16 14:57:36 | [models/city/the_city.x](../../assets/original/models/city/the_city.x) | Add file |
| `1c274717` | 2004-04-17 04:56:54 | [models/city/the_city.max](../../assets/original/models/city/the_city.max) | Preserve the 16 April city model |
| `0d64bb9c` | 2004-04-17 04:57:04 | [models/city/the_city.3DS](../../assets/original/models/city/the_city.3DS) | Add file |
| `a0d41b58` | 2004-04-18 04:30:06 | [data/bezier.dfw](../../assets/original/data/bezier.dfw) | Add file |
| `1a0129ce` | 2004-04-18 20:26:08 | [data/city/ryanBounds.dat](../../assets/original/data/city/ryanBounds.dat) | Add file |
| `91b5dae1` | 2004-04-19 16:28:28 | [data/city/midBounds.dat](../../assets/original/data/city/midBounds.dat) | Add file |
| `af5d9607` | 2004-04-19 16:28:28 | [data/editor/curves.dat](../../assets/original/data/editor/curves.dat) | Preserve the first editor working data |
| `95f1d12b` | 2004-04-19 18:05:38 | [data/city/flyThoughBounds.dat](../../assets/original/data/city/flyThoughBounds.dat) | Add file |
| `495ee6f3` | 2004-04-19 22:35:38 | [data/editor/otherBounds (unfinnished).dat](../../assets/original/data/editor/otherBounds%20%28unfinnished%29.dat) | Add file |
| `6c6f82d2` | 2004-04-20 03:34:00 | [models/Spacecraft/Missile/cannon1.x](../../assets/original/models/Spacecraft/Missile/cannon1.x) | Add file |
| `43d0543a` | 2004-04-20 03:34:00 | [models/cannon1.x](../../assets/original/models/cannon1.x) | Add file |
| `33be6333` | 2004-04-20 03:34:00 | [textures/cannon1.bmp](../../assets/original/textures/cannon1.bmp) | Add file |
| `b9229ddb` | 2004-04-20 17:41:16 | [data/city/otherBounds.dat](../../assets/original/data/city/otherBounds.dat) | Add file |
| `bc8ddd56` | 2004-04-22 14:42:26 | [data/dragon/curve1.dat](../../assets/original/data/dragon/curve1.dat) | Add file |
| `fb54a1b2` | 2004-04-23 04:42:26 | [data/editor/curves.dat](../../assets/original/data/editor/curves.dat) | Update the editor working data with a flight path |
| `c1297087` | 2004-04-23 09:13:30 | [textures/Spacecraft/Missile/cannon1.bmp](../../assets/original/textures/Spacecraft/Missile/cannon1.bmp) | Add file |
| `08d3e1ff` | 2004-04-26 11:54:38 | [data/dragon/curve2.dat](../../assets/original/data/dragon/curve2.dat) | Add file |
| `1bec7e32` | 2004-04-26 12:18:56 | [data/dragon/curve3.dat](../../assets/original/data/dragon/curve3.dat) | Add file |
| `1fb0637a` | 2004-04-26 12:59:26 | [data/dragon/curve4.dat](../../assets/original/data/dragon/curve4.dat) | Add file |
| `934e4cc4` | 2004-05-04 06:43:52 | [sounds/dragon_raw1.wav](../../assets/original/sounds/dragon_raw1.wav) | Recover the dragon roar referenced by SoundDX9 from the CD |
| `3c5fb522` | 2004-05-04 07:25:38 | [sounds/dragon_hit_die1.wav](../../assets/original/sounds/dragon_hit_die1.wav) | Add file |
| `a03f805c` | 2004-05-04 07:26:08 | [sounds/dragon_raw2.wav](../../assets/original/sounds/dragon_raw2.wav) | Add file |
| `c10e32c1` | 2004-05-04 07:31:04 | [sounds/engine_startup.wav](../../assets/original/sounds/engine_startup.wav) | Add file |
| `2dd78899` | 2004-05-04 08:01:10 | [sounds/collide.wav](../../assets/original/sounds/collide.wav) | Add file |
| `5e004368` | 2004-05-04 08:06:32 | [sounds/bullet_hit.wav](../../assets/original/sounds/bullet_hit.wav) | Add file |
| `26a21a16` | 2004-05-04 14:35:16 | [sounds/lost_game.wav](../../assets/original/sounds/lost_game.wav) | Add file |
| `715d2ed6` | 2004-05-04 18:28:48 | [artwork/lose_game.bmp](../../assets/original/artwork/lose_game.bmp) | Add file |
| `a4371197` | 2004-05-04 18:40:28 | [artwork/win_game.bmp](../../assets/original/artwork/win_game.bmp) | Add file |
| `42ece259` | 2004-05-05 03:35:22 | [textures/city/ryan.bmp](../../assets/original/textures/city/ryan.bmp) | Update the building texture for the final game |
| `64b5c3db` | 2004-05-05 08:40:36 | [artwork/bin/win_game.bmp](../../assets/original/artwork/bin/win_game.bmp) | Preserve the alternative victory screen from the binary distribution |
| `5b7834ed` | 2004-05-05 08:49:32 | [artwork/c2.bmp](../../assets/original/artwork/c2.bmp) | Add file |
| `6721388a` | 2004-05-05 15:13:08 | [artwork/TitlePage.bmp](../../assets/original/artwork/TitlePage.bmp) | Add file |
| `3e9d4618` | 2004-05-05 15:13:52 | [artwork/TitlePageNORM.jpg](../../assets/original/artwork/TitlePageNORM.jpg) | Add file |
| `afde6aaf` | 2004-05-22 11:07:34 | [sounds/music space.mp3](../../assets/original/sounds/music%20space.mp3) | Add file |

</details>

## External and unattributed imports

<details>
<summary>Show 162 commits</summary>

| Commit | Date and time | File | Source or classification |
| --- | --- | --- | --- |
| `52241ed2` | 2026-12-19 13:18:49 | [artwork/dragon.jpg](../../assets/original/artwork/dragon.jpg) | External or unattributed artwork |
| `a4d8b4cb` | 2026-12-19 13:18:50 | [artwork/forward.bmp](../../assets/original/artwork/forward.bmp) | External or unattributed artwork |
| `569d5a52` | 2026-12-19 13:18:51 | [models/dragon/dragon.x](../../assets/original/models/dragon/dragon.x) | Adapted external dragon |
| `24ead03e` | 2026-12-19 13:18:52 | [models/skybox2.x](../../assets/original/models/skybox2.x) | Legacy sample asset |
| `677836f6` | 2026-12-19 13:18:53 | [models/xFiles/bigship1.x](../../assets/original/models/xFiles/bigship1.x) | Legacy sample asset |
| `2d811811` | 2026-12-19 13:18:54 | [models/xFiles/concept plane 3.x](../../assets/original/models/xFiles/concept%20plane%203.x) | Legacy sample asset |
| `bc4c8a81` | 2026-12-19 13:18:55 | [models/xFiles/shusui.x](../../assets/original/models/xFiles/shusui.x) | Legacy sample asset |
| `da27e225` | 2026-12-19 13:18:56 | [models/xFiles/space station 5.x](../../assets/original/models/xFiles/space%20station%205.x) | Legacy sample asset |
| `2d27cba7` | 2026-12-19 13:18:57 | [models/xFiles/space station 7.x](../../assets/original/models/xFiles/space%20station%207.x) | Legacy sample asset |
| `f6513062` | 2026-12-19 13:18:58 | [models/xFiles/spaceship 13.x](../../assets/original/models/xFiles/spaceship%2013.x) | Legacy sample asset |
| `d8c9a18e` | 2026-12-19 13:18:59 | [models/xFiles/spaceship 2.x](../../assets/original/models/xFiles/spaceship%202.x) | Legacy sample asset |
| `4b4b0979` | 2026-12-19 13:19:00 | [models/xFiles/spaceship 5.x](../../assets/original/models/xFiles/spaceship%205.x) | Legacy sample asset |
| `2c1250af` | 2026-12-19 13:19:01 | [models/xFiles/spaceship 8.x](../../assets/original/models/xFiles/spaceship%208.x) | Legacy sample asset |
| `e99e6561` | 2026-12-19 13:19:02 | [models/xFiles/sphere.x](../../assets/original/models/xFiles/sphere.x) | Legacy sample asset |
| `476afd7c` | 2026-12-19 13:19:03 | [models/xFiles/sphere0.x](../../assets/original/models/xFiles/sphere0.x) | Legacy sample asset |
| `063f9ed8` | 2026-12-19 13:19:04 | [models/xFiles/sphere4.x](../../assets/original/models/xFiles/sphere4.x) | Legacy sample asset |
| `a7dad822` | 2026-12-19 13:19:05 | [models/xFiles/star sail.x](../../assets/original/models/xFiles/star%20sail.x) | Legacy sample asset |
| `a8d171cc` | 2026-12-19 13:19:06 | [sounds/LAN1SHUT.wav](../../assets/original/sounds/LAN1SHUT.wav) | Legacy audio of external or uncertain origin |
| `2cc76ff4` | 2026-12-19 13:19:07 | [sounds/R2_2.wav](../../assets/original/sounds/R2_2.wav) | Legacy audio of external or uncertain origin |
| `70ca45f4` | 2026-12-19 13:19:08 | [sounds/blaster.wav](../../assets/original/sounds/blaster.wav) | Legacy audio of external or uncertain origin |
| `437874fc` | 2026-12-19 13:19:09 | [sounds/e1.wav](../../assets/original/sounds/e1.wav) | Legacy audio of external or uncertain origin |
| `1534beae` | 2026-12-19 13:19:10 | [sounds/intro.wav](../../assets/original/sounds/intro.wav) | Legacy audio of external or uncertain origin |
| `7c1bdf59` | 2026-12-19 13:19:11 | [sounds/pulse.wav](../../assets/original/sounds/pulse.wav) | Legacy audio of external or uncertain origin |
| `b67d4c69` | 2026-12-19 13:19:12 | [sounds/starsng.wav](../../assets/original/sounds/starsng.wav) | Legacy audio of external or uncertain origin |
| `e53c5053` | 2026-12-19 13:19:13 | [sounds/stationthrob.wav](../../assets/original/sounds/stationthrob.wav) | Legacy audio of external or uncertain origin |
| `ec9a7b32` | 2026-12-19 13:19:14 | [sounds/win_game.wav](../../assets/original/sounds/win_game.wav) | Legacy audio of external or uncertain origin |
| `8f455fcc` | 2026-12-19 13:19:15 | [textures/SkyBox_Back.bmp](../../assets/original/textures/SkyBox_Back.bmp) | External or unattributed artwork |
| `d6f01fda` | 2026-12-19 13:19:16 | [textures/SkyBox_Back.jpg](../../assets/original/textures/SkyBox_Back.jpg) | External or unattributed artwork |
| `c64f01ac` | 2026-12-19 13:19:17 | [textures/SkyBox_Front.bmp](../../assets/original/textures/SkyBox_Front.bmp) | External or unattributed artwork |
| `fce8b1bf` | 2026-12-19 13:19:18 | [textures/SkyBox_Front.jpg](../../assets/original/textures/SkyBox_Front.jpg) | External or unattributed artwork |
| `6b1630c1` | 2026-12-19 13:19:19 | [textures/SkyBox_Left.bmp](../../assets/original/textures/SkyBox_Left.bmp) | External or unattributed artwork |
| `fd2794f2` | 2026-12-19 13:19:20 | [textures/SkyBox_Left.jpg](../../assets/original/textures/SkyBox_Left.jpg) | External or unattributed artwork |
| `6e4dfffc` | 2026-12-19 13:19:21 | [textures/SkyBox_Right.bmp](../../assets/original/textures/SkyBox_Right.bmp) | External or unattributed artwork |
| `fa3a0c76` | 2026-12-19 13:19:22 | [textures/SkyBox_Right.jpg](../../assets/original/textures/SkyBox_Right.jpg) | External or unattributed artwork |
| `89b1ce7c` | 2026-12-19 13:19:23 | [textures/SkyBox_Top.bmp](../../assets/original/textures/SkyBox_Top.bmp) | External or unattributed artwork |
| `c4dad0ea` | 2026-12-19 13:19:24 | [textures/SkyBox_Top.jpg](../../assets/original/textures/SkyBox_Top.jpg) | External or unattributed artwork |
| `6256dd5c` | 2026-12-19 13:19:25 | [textures/Skybox_Bottom.bmp](../../assets/original/textures/Skybox_Bottom.bmp) | External or unattributed artwork |
| `c798d009` | 2026-12-19 13:19:26 | [textures/Skybox_Bottom.jpg](../../assets/original/textures/Skybox_Bottom.jpg) | External or unattributed artwork |
| `48b67854` | 2026-12-19 13:19:27 | [textures/city/bulky.bmp](../../assets/original/textures/city/bulky.bmp) | External or unattributed artwork |
| `3f3b5daa` | 2026-12-19 13:19:28 | [textures/city/flyt2.bmp](../../assets/original/textures/city/flyt2.bmp) | External or unattributed artwork |
| `64ae1976` | 2026-12-19 13:19:29 | [textures/city/flyt3.bmp](../../assets/original/textures/city/flyt3.bmp) | External or unattributed artwork |
| `51847a79` | 2026-12-19 13:19:30 | [textures/city/grass.BMP](../../assets/original/textures/city/grass.BMP) | External or unattributed artwork |
| `fb1d2cfe` | 2026-12-19 13:19:31 | [textures/city/ruin1.bmp](../../assets/original/textures/city/ruin1.bmp) | External or unattributed artwork |
| `5f4de4ec` | 2026-12-19 13:19:32 | [textures/city/undrgrd.bmp](../../assets/original/textures/city/undrgrd.bmp) | External or unattributed artwork |
| `d59a79a0` | 2026-12-19 13:19:33 | [textures/city/undrgrd.bmp](../../assets/original/textures/city/undrgrd.bmp) | External or unattributed artwork |
| `d4cf0027` | 2026-12-19 13:19:34 | [textures/dragon/BODY.png](../../assets/original/textures/dragon/BODY.png) | Adapted external dragon |
| `d3b08d8a` | 2026-12-19 13:19:35 | [textures/dragon/HEAD4.png](../../assets/original/textures/dragon/HEAD4.png) | Adapted external dragon |
| `e109c571` | 2026-12-19 13:19:36 | [textures/dragon/LEGS.png](../../assets/original/textures/dragon/LEGS.png) | Adapted external dragon |
| `515efdff` | 2026-12-19 13:19:37 | [textures/panel03.bmp](../../assets/original/textures/panel03.bmp) | External or unattributed artwork |
| `92854d29` | 2026-12-19 13:19:38 | [textures/particle.bmp](../../assets/original/textures/particle.bmp) | Legacy sample asset |
| `30482c1d` | 2026-12-19 13:19:39 | [editor/camera.cpp](../../legacy/editor/camera.cpp) | Frank Luna camera |
| `63a0c0c4` | 2026-12-19 13:19:40 | [editor/camera.h](../../legacy/editor/camera.h) | Frank Luna camera |
| `a810a26a` | 2026-12-19 13:19:41 | [editor/d3dfont.cpp](../../legacy/editor/d3dfont.cpp) | Microsoft DirectX helper |
| `bc53e4d8` | 2026-12-19 13:19:42 | [editor/d3dfont.h](../../legacy/editor/d3dfont.h) | Microsoft DirectX helper |
| `d27d51a1` | 2026-12-19 13:19:43 | [editor/d3dutil.h](../../legacy/editor/d3dutil.h) | Microsoft DirectX helper |
| `b687c55a` | 2026-12-19 13:19:44 | [editor/dxutil.h](../../legacy/editor/dxutil.h) | Microsoft DirectX helper |
| `6d0c8f94` | 2026-12-19 13:19:45 | [game/Base.cpp](../../legacy/game/Base.cpp) | Unattributed support code |
| `4640b083` | 2026-12-19 13:19:46 | [game/Base.h](../../legacy/game/Base.h) | Unattributed support code |
| `75a19e44` | 2026-12-19 13:19:47 | [game/Panel.cpp](../../legacy/game/Panel.cpp) | Unattributed support code |
| `d317c7e0` | 2026-12-19 13:19:48 | [game/Panel.h](../../legacy/game/Panel.h) | Unattributed support code |
| `6347da8d` | 2026-12-19 13:19:49 | [game/d3dfile.cpp](../../legacy/game/d3dfile.cpp) | Microsoft DirectX helper |
| `960c2503` | 2026-12-19 13:19:50 | [game/d3dfile.h](../../legacy/game/d3dfile.h) | Microsoft DirectX helper |
| `fdbabd6e` | 2026-12-19 13:19:51 | [game/d3dfont.cpp](../../legacy/game/d3dfont.cpp) | Microsoft DirectX helper |
| `0ac8fb11` | 2026-12-19 13:19:52 | [game/d3dfont.h](../../legacy/game/d3dfont.h) | Microsoft DirectX helper |
| `cbf5d63e` | 2026-12-19 13:19:53 | [game/d3dutil.cpp](../../legacy/game/d3dutil.cpp) | Microsoft DirectX helper |
| `0b842849` | 2026-12-19 13:19:54 | [game/d3dutil.h](../../legacy/game/d3dutil.h) | Microsoft DirectX helper |
| `98ae3e33` | 2026-12-19 13:19:55 | [game/dmutil.cpp](../../legacy/game/dmutil.cpp) | Microsoft DirectX helper |
| `305e604d` | 2026-12-19 13:19:56 | [game/dmutil.h](../../legacy/game/dmutil.h) | Microsoft DirectX helper |
| `570e8008` | 2026-12-19 13:19:57 | [game/dsutil.cpp](../../legacy/game/dsutil.cpp) | Microsoft DirectX helper |
| `504e6897` | 2026-12-19 13:19:58 | [game/dsutil.h](../../legacy/game/dsutil.h) | Microsoft DirectX helper |
| `899d7f3a` | 2026-12-19 13:19:59 | [game/dxutil.cpp](../../legacy/game/dxutil.cpp) | Microsoft DirectX helper |
| `8c295ae4` | 2026-12-19 13:20:00 | [game/dxutil.h](../../legacy/game/dxutil.h) | Microsoft DirectX helper |
| `dd69b948` | 2026-12-19 13:20:01 | [game/rocket.h](../../legacy/game/rocket.h) | Unattributed particle header |
| `ac715d65` | 2026-12-19 13:20:02 | [Chap04/Data/Tiny_skin.bmp](../../third-party/examples/Chap04/Data/Tiny_skin.bmp) | External sample |
| `04394ce4` | 2026-12-19 13:20:03 | [Chap04/Data/tiny.x](../../third-party/examples/Chap04/Data/tiny.x) | External sample |
| `54a1b393` | 2026-12-19 13:20:04 | [Chap04/README.md](../../third-party/examples/Chap04/README.md) | External sample |
| `a6028c5c` | 2026-12-19 13:20:05 | [Chap04/Skeletal/Skeletal.dsp](../../third-party/examples/Chap04/Skeletal/Skeletal.dsp) | External sample |
| `0ac920bc` | 2026-12-19 13:20:06 | [Chap04/Skeletal/Skeletal.dsw](../../third-party/examples/Chap04/Skeletal/Skeletal.dsw) | External sample |
| `4ee325af` | 2026-12-19 13:20:07 | [Chap04/Skeletal/WinMain.cpp](../../third-party/examples/Chap04/Skeletal/WinMain.cpp) | External sample |
| `92d02165` | 2026-12-19 13:20:08 | [menu-highscore/Ai.cpp](../../third-party/examples/menu-highscore/Ai.cpp) | External sample |
| `e776aaa8` | 2026-12-19 13:20:09 | [menu-highscore/Ai.h](../../third-party/examples/menu-highscore/Ai.h) | External sample |
| `926348d5` | 2026-12-19 13:20:10 | [menu-highscore/Bgclk.wav](../../third-party/examples/menu-highscore/Bgclk.wav) | External sample |
| `addd805e` | 2026-12-19 13:20:11 | [menu-highscore/Bmp.cpp](../../third-party/examples/menu-highscore/Bmp.cpp) | External sample |
| `0cd16fed` | 2026-12-19 13:20:12 | [menu-highscore/Bmp.h](../../third-party/examples/menu-highscore/Bmp.h) | External sample |
| `1eee0de9` | 2026-12-19 13:20:13 | [menu-highscore/Boom.wav](../../third-party/examples/menu-highscore/Boom.wav) | External sample |
| `d3dec206` | 2026-12-19 13:20:14 | [menu-highscore/Bsprite.cpp](../../third-party/examples/menu-highscore/Bsprite.cpp) | External sample |
| `d9f07375` | 2026-12-19 13:20:15 | [menu-highscore/Bsprite.h](../../third-party/examples/menu-highscore/Bsprite.h) | External sample |
| `d843b8e0` | 2026-12-19 13:20:16 | [menu-highscore/Buttons.bmp](../../third-party/examples/menu-highscore/Buttons.bmp) | External sample |
| `b190cb93` | 2026-12-19 13:20:17 | [menu-highscore/Buttons.cpp](../../third-party/examples/menu-highscore/Buttons.cpp) | External sample |
| `f882563d` | 2026-12-19 13:20:18 | [menu-highscore/Buttons.h](../../third-party/examples/menu-highscore/Buttons.h) | External sample |
| `2397dac2` | 2026-12-19 13:20:19 | [menu-highscore/Caw.wav](../../third-party/examples/menu-highscore/Caw.wav) | External sample |
| `c8fdf36f` | 2026-12-19 13:20:20 | [menu-highscore/Congrats.wav](../../third-party/examples/menu-highscore/Congrats.wav) | External sample |
| `cb69259b` | 2026-12-19 13:20:21 | [menu-highscore/Credits.bmp](../../third-party/examples/menu-highscore/Credits.bmp) | External sample |
| `57e047e3` | 2026-12-19 13:20:22 | [menu-highscore/Csprite.cpp](../../third-party/examples/menu-highscore/Csprite.cpp) | External sample |
| `b71ac0c4` | 2026-12-19 13:20:23 | [menu-highscore/Csprite.h](../../third-party/examples/menu-highscore/Csprite.h) | External sample |
| `35f14a9b` | 2026-12-19 13:20:24 | [menu-highscore/Defines.h](../../third-party/examples/menu-highscore/Defines.h) | External sample |
| `a335cc78` | 2026-12-19 13:20:25 | [menu-highscore/Dmenu.bmp](../../third-party/examples/menu-highscore/Dmenu.bmp) | External sample |
| `0deb33ec` | 2026-12-19 13:20:26 | [menu-highscore/Failed.wav](../../third-party/examples/menu-highscore/Failed.wav) | External sample |
| `2e448082` | 2026-12-19 13:20:27 | [menu-highscore/Farm.BMP](../../third-party/examples/menu-highscore/Farm.BMP) | External sample |
| `b4e7c35a` | 2026-12-19 13:20:28 | [menu-highscore/Gtimer.cpp](../../third-party/examples/menu-highscore/Gtimer.cpp) | External sample |
| `4cbabc50` | 2026-12-19 13:20:29 | [menu-highscore/Gtimer.h](../../third-party/examples/menu-highscore/Gtimer.h) | External sample |
| `531ac523` | 2026-12-19 13:20:30 | [menu-highscore/Gun.wav](../../third-party/examples/menu-highscore/Gun.wav) | External sample |
| `a5f801d5` | 2026-12-19 13:20:31 | [menu-highscore/Help000.bmp](../../third-party/examples/menu-highscore/Help000.bmp) | External sample |
| `a98a4646` | 2026-12-19 13:20:32 | [menu-highscore/Help001.bmp](../../third-party/examples/menu-highscore/Help001.bmp) | External sample |
| `31e905c1` | 2026-12-19 13:20:33 | [menu-highscore/Help002.bmp](../../third-party/examples/menu-highscore/Help002.bmp) | External sample |
| `d81cc7ae` | 2026-12-19 13:20:34 | [menu-highscore/Help003.bmp](../../third-party/examples/menu-highscore/Help003.bmp) | External sample |
| `2df36a1e` | 2026-12-19 13:20:35 | [menu-highscore/Help004.bmp](../../third-party/examples/menu-highscore/Help004.bmp) | External sample |
| `0a586818` | 2026-12-19 13:20:36 | [menu-highscore/Help005.bmp](../../third-party/examples/menu-highscore/Help005.bmp) | External sample |
| `a63d743c` | 2026-12-19 13:20:37 | [menu-highscore/Hscore.BMP](../../third-party/examples/menu-highscore/Hscore.BMP) | External sample |
| `88d7e333` | 2026-12-19 13:20:38 | [menu-highscore/Input.cpp](../../third-party/examples/menu-highscore/Input.cpp) | External sample |
| `3a0b2f7a` | 2026-12-19 13:20:39 | [menu-highscore/Input.h](../../third-party/examples/menu-highscore/Input.h) | External sample |
| `676ea001` | 2026-12-19 13:20:40 | [menu-highscore/Joystick.cpp](../../third-party/examples/menu-highscore/Joystick.cpp) | External sample |
| `89c13482` | 2026-12-19 13:20:41 | [menu-highscore/Joystick.h](../../third-party/examples/menu-highscore/Joystick.h) | External sample |
| `02394367` | 2026-12-19 13:20:42 | [menu-highscore/Life.wav](../../third-party/examples/menu-highscore/Life.wav) | External sample |
| `dc61b5d6` | 2026-12-19 13:20:43 | [menu-highscore/Main.cpp](../../third-party/examples/menu-highscore/Main.cpp) | External sample |
| `4017ae00` | 2026-12-19 13:20:44 | [menu-highscore/Menu.bmp](../../third-party/examples/menu-highscore/Menu.bmp) | External sample |
| `15ee6e15` | 2026-12-19 13:20:45 | [menu-highscore/Newhsc.bmp](../../third-party/examples/menu-highscore/Newhsc.bmp) | External sample |
| `a6c98ed6` | 2026-12-19 13:20:46 | [menu-highscore/Objects.cpp](../../third-party/examples/menu-highscore/Objects.cpp) | External sample |
| `9567106e` | 2026-12-19 13:20:47 | [menu-highscore/Objects.h](../../third-party/examples/menu-highscore/Objects.h) | External sample |
| `c00c340d` | 2026-12-19 13:20:48 | [menu-highscore/Objman.cpp](../../third-party/examples/menu-highscore/Objman.cpp) | External sample |
| `af28d974` | 2026-12-19 13:20:49 | [menu-highscore/Objman.h](../../third-party/examples/menu-highscore/Objman.h) | External sample |
| `3e8e8d36` | 2026-12-19 13:20:50 | [menu-highscore/Pageturn.wav](../../third-party/examples/menu-highscore/Pageturn.wav) | External sample |
| `06a8f8fd` | 2026-12-19 13:20:51 | [menu-highscore/Psound.cpp](../../third-party/examples/menu-highscore/Psound.cpp) | External sample |
| `676f33a4` | 2026-12-19 13:20:52 | [menu-highscore/Psound.h](../../third-party/examples/menu-highscore/Psound.h) | External sample |
| `b8804d96` | 2026-12-19 13:20:53 | [menu-highscore/Putt0.wav](../../third-party/examples/menu-highscore/Putt0.wav) | External sample |
| `78913b44` | 2026-12-19 13:20:54 | [menu-highscore/Putt1.wav](../../third-party/examples/menu-highscore/Putt1.wav) | External sample |
| `f37e529d` | 2026-12-19 13:20:55 | [menu-highscore/Putt2.wav](../../third-party/examples/menu-highscore/Putt2.wav) | External sample |
| `6d5232bf` | 2026-12-19 13:20:56 | [menu-highscore/Random.cpp](../../third-party/examples/menu-highscore/Random.cpp) | External sample |
| `22f91619` | 2026-12-19 13:20:57 | [menu-highscore/Random.h](../../third-party/examples/menu-highscore/Random.h) | External sample |
| `919f6353` | 2026-12-19 13:20:58 | [menu-highscore/Sbmp.cpp](../../third-party/examples/menu-highscore/Sbmp.cpp) | External sample |
| `fa11855a` | 2026-12-19 13:20:59 | [menu-highscore/Sbmp.h](../../third-party/examples/menu-highscore/Sbmp.h) | External sample |
| `60e2776f` | 2026-12-19 13:21:00 | [menu-highscore/Score.cpp](../../third-party/examples/menu-highscore/Score.cpp) | External sample |
| `b63c12d7` | 2026-12-19 13:21:01 | [menu-highscore/Score.h](../../third-party/examples/menu-highscore/Score.h) | External sample |
| `3c67e5a1` | 2026-12-19 13:21:02 | [menu-highscore/Smarts.wav](../../third-party/examples/menu-highscore/Smarts.wav) | External sample |
| `15360b78` | 2026-12-19 13:21:03 | [menu-highscore/Smclk.wav](../../third-party/examples/menu-highscore/Smclk.wav) | External sample |
| `91bc1231` | 2026-12-19 13:21:04 | [menu-highscore/Sndlist.h](../../third-party/examples/menu-highscore/Sndlist.h) | External sample |
| `5914c903` | 2026-12-19 13:21:05 | [menu-highscore/Sound.cpp](../../third-party/examples/menu-highscore/Sound.cpp) | External sample |
| `99d6a1df` | 2026-12-19 13:21:06 | [menu-highscore/Sound.h](../../third-party/examples/menu-highscore/Sound.h) | External sample |
| `5f5d5583` | 2026-12-19 13:21:07 | [menu-highscore/Sprites.bmp](../../third-party/examples/menu-highscore/Sprites.bmp) | External sample |
| `ea9e8610` | 2026-12-19 13:21:08 | [menu-highscore/Stings.wav](../../third-party/examples/menu-highscore/Stings.wav) | External sample |
| `a34687dd` | 2026-12-19 13:21:09 | [menu-highscore/Success.wav](../../third-party/examples/menu-highscore/Success.wav) | External sample |
| `52c649e4` | 2026-12-19 13:21:10 | [menu-highscore/Text.bmp](../../third-party/examples/menu-highscore/Text.bmp) | External sample |
| `2ceeca28` | 2026-12-19 13:21:11 | [menu-highscore/Text.cpp](../../third-party/examples/menu-highscore/Text.cpp) | External sample |
| `29098e16` | 2026-12-19 13:21:12 | [menu-highscore/Text.h](../../third-party/examples/menu-highscore/Text.h) | External sample |
| `ff5465e4` | 2026-12-19 13:21:13 | [menu-highscore/Thump.wav](../../third-party/examples/menu-highscore/Thump.wav) | External sample |
| `76edc18a` | 2026-12-19 13:21:14 | [menu-highscore/Timer.cpp](../../third-party/examples/menu-highscore/Timer.cpp) | External sample |
| `f29fc0b9` | 2026-12-19 13:21:15 | [menu-highscore/Timer.h](../../third-party/examples/menu-highscore/Timer.h) | External sample |
| `f390e674` | 2026-12-19 13:21:16 | [menu-highscore/Title.bmp](../../third-party/examples/menu-highscore/Title.bmp) | External sample |
| `489c1a50` | 2026-12-19 13:21:17 | [menu-highscore/Topscore.cpp](../../third-party/examples/menu-highscore/Topscore.cpp) | External sample |
| `40c3d711` | 2026-12-19 13:21:18 | [menu-highscore/Topscore.h](../../third-party/examples/menu-highscore/Topscore.h) | External sample |
| `9cb514a9` | 2026-12-19 13:21:19 | [menu-highscore/Twchar.wav](../../third-party/examples/menu-highscore/Twchar.wav) | External sample |
| `00f7a3e6` | 2026-12-19 13:21:20 | [menu-highscore/Twret.wav](../../third-party/examples/menu-highscore/Twret.wav) | External sample |
| `f2821425` | 2026-12-19 13:21:21 | [menu-highscore/Twspace.wav](../../third-party/examples/menu-highscore/Twspace.wav) | External sample |
| `154db5b3` | 2026-12-19 13:21:22 | [menu-highscore/View.cpp](../../third-party/examples/menu-highscore/View.cpp) | External sample |
| `1f69bc40` | 2026-12-19 13:21:23 | [menu-highscore/View.h](../../third-party/examples/menu-highscore/View.h) | External sample |
| `b18446f1` | 2026-12-19 13:21:24 | [menu-highscore/bckgnd.bmp](../../third-party/examples/menu-highscore/bckgnd.bmp) | External sample |
| `b73850cb` | 2026-12-19 13:21:25 | [menu-highscore/credits.wav](../../third-party/examples/menu-highscore/credits.wav) | External sample |
| `8b846327` | 2026-12-19 13:21:26 | [menu-highscore/ddsetup.cpp](../../third-party/examples/menu-highscore/ddsetup.cpp) | External sample |
| `b985553d` | 2026-12-19 13:21:27 | [menu-highscore/intro.wav](../../third-party/examples/menu-highscore/intro.wav) | External sample |
| `e8c72649` | 2026-12-19 13:21:28 | [menu-highscore/larc.bmp](../../third-party/examples/menu-highscore/larc.bmp) | External sample |
| `2c1b2bfc` | 2026-12-19 13:21:29 | [menu-highscore/larc.wav](../../third-party/examples/menu-highscore/larc.wav) | External sample |
| `886048de` | 2026-12-19 13:21:30 | [menu-highscore/success.bmp](../../third-party/examples/menu-highscore/success.bmp) | External sample |

</details>
