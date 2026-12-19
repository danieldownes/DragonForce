# Dragon Force GLB models

![Rendered views of the city, player spacecraft and dragon at independent scales](model-preview.jpg)

The [model manifest](../../assets/converted/models/manifest.json) maps the 36 DirectX files and one 3DS export to 34 standalone GLBs. Three pairs were byte-identical. The manifest records one output per pair, both source paths, a source hash, the embedded textures, local bounds and triangle count. All ten meshes [loaded by the game](../../legacy/game/Meshes%20and%20Matrices.cpp#L310-L408) have their original textures.

## Placing the game models

The models and [level data](level-data.md) use right-handed coordinates, with Y up. Each source point becomes `[x, y, -z]`. The exporter bakes the file’s mesh frames into the vertices, preserving the original pivot and scale. The changes below belong to the scene that loads them. Do not mirror the models again.

| Role | Model | Placement or rendering |
| --- | --- | --- |
| Island | [the_city.glb](../../assets/converted/models/city/the_city.glb) | Set the city root position to `[-7, -10, -10]`. Leave the world-space paths and collision boxes alone. |
| Player | [sc20.glb](../../assets/converted/models/sc20.glb) | Nose points along +Z. Use the [0.04 combat scale](../../legacy/game/Meshes%20and%20Matrices.cpp#L2313-L2318) or 0.1 for the departure sequence. See the [flight controls proposal](flight-controls.md). |
| Patrol | [scPatrol.glb](../../assets/converted/models/scPatrol.glb) | Same forward direction as the player, with separate patrol markings. |
| Dragon | [dragon.glb](../../assets/converted/models/dragon/dragon.glb) | The head faces +Z. Scale by 0.03 and offset by `[0, 0, -0.09]` relative to the path pivot. |
| Station | [stationv4.glb](../../assets/converted/models/stationv4.glb) | Preserve the station pivot. The [departure scene](../../legacy/game/Meshes%20and%20Matrices.cpp#L810-L850) uses 2.5 scale. |
| Supply and repair | [SupplyRepair.glb](../../assets/converted/models/SupplyRepair.glb) | Four parts retain the assembled layout. |
| Hyperspace | [hspace.glb](../../assets/converted/models/hspace.glb) | The textured tunnel is unlit and visible from the inside. |
| Sky | [skybox2.glb](../../assets/converted/models/skybox2.glb) | Six unlit faces use the original JPEGs. The [combat scene](../../legacy/game/Meshes%20and%20Matrices.cpp#L2055-L2072) scales the sky by 500. |
| Engine | [RocketMotor.glb](../../assets/converted/models/Spacecraft/Engine/RocketMotor.glb) | Use additive blending for the engine glow. |
| Missile | [cannon1.glb](../../assets/converted/models/Spacecraft/Missile/cannon1.glb) | Use additive blending for the weapon effect. |

The original [mesh loader](../../legacy/game/Mesh.cpp) uses the game root for the missile and engine textures. The files in the matching subfolders have different pixels. The GLBs embed the root versions, while the city and dragon use their own subfolders. JPEG and PNG images keep their original bytes. BMPs become lossless RGB PNGs.

The materials approximate Direct3D 9 lighting with double-sided, nonmetallic surfaces. Sky and effect materials use `KHR_materials_unlit`. Standard glTF cannot express the original additive pass, so the materials mark it with `extras.legacyBlending = "additive"`. The renderer must enable additive blending for these effects.

## Dragon animation

The legacy renderer draws a static mesh and moves it along the path. The file also contains a 50-joint skeleton and the `Anim-1` clip. The GLB loads in the original static pose and the clip can be played separately. The clip contains 61 samples per joint at ticks 0 through 60. Its source gives no frame rate, so the converter uses 30 ticks per second for a two-second loop.

The mesh includes a nested frame translation that the inverse bind matrices exclude. The exporter handles the two frames separately, anchors the clip at the pelvis, and splits sheared wing transforms into rotation and scale nodes. It keeps the four largest influences per vertex and normalises them for Three.js. The source contains up to seven, so animation deformation can differ slightly. The originals remain available for a higher-influence renderer.

## Other files and limits

- Eleven GLBs are earlier designs, alternative exports or editor assets. The [3DS city](../../assets/converted/models/city/the_city-3ds.glb) and the game’s DirectX city both contain 5,566 triangles and have matching bounds. The native `.max` scene and `.uvw` editing data remain in [the archive](../../assets/original/models/).
- The two early `_sc20` variants refer to missing `spacecraft_textures_design3` files. They use the matching JPEG or PNG version of `spacecra`. One unwrapped part of the early `city.x` has no UVs and uses its diffuse colour.
- Thirteen [sample meshes](../../assets/converted/models/xFiles/) carry the role `reference`. The source of `sphere.glb` names a missing `earth.bmp`, so the sphere uses its material colour. None of the ten game models depend on these samples.
- Keep reference files separate from any release. Six Viewpoint samples contain embedded DirectX-specific notices. The GLBs preserve those notices in `asset.copyright`. Review [external sources and terms](../../third-party/README.md) before publishing.

## Rebuild and verify

Use a virtual environment with Python 3.12. From the repository root, run the following with the environment active.

```sh
python -m pip install -r tools/converters/requirements.txt
python tools/converters/convert_models.py
python tools/converters/convert_level.py
python -m unittest discover -s tools/converters -v
```

Pass `--check` to either converter to compare a fresh build with the committed outputs without rewriting them. The model build uses native dependencies, so binary comparisons are most useful on the same platform. The [model tests](../../tools/converters/test_models.py) independently read the GLB chunks, verify texture pixels and source hashes, check rest transforms and key times, and compare city vertices with [collision boxes](../../assets/converted/data/city-collisions.json). With the game translation, 90.3% of exported vertices are inside a solid expanded by two units on each axis, compared with 13.9% at the origin. This is a placement check. Individual hit boxes can still be approximate.

All 34 files passed Khronos glTF Validator with zero errors and zero warnings. Its informational messages report non-power-of-two image dimensions and some degenerate triangles retained from the original sources. Three.js GLTFLoader also parsed every file in a geometry smoke test. The preview above uses separate lighting and framing for each mesh.
