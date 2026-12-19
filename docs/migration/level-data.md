# Flight paths and city collisions

Place the converted city model and its [collision meshes](#island-city-collision-meshes) at **`[-7, -10, -10]` with scale 1**. The archived collision boxes and flight paths already use world coordinates.

| Output | Contents |
| --- | --- |
| [Flight paths](../../assets/converted/data/flight-paths.json) | Four looping paths with 36 cubic Bézier segments and 144 control points |
| [City collisions](../../assets/converted/data/city-collisions.json) | Four partitions containing 136 usable solids, four partition bounds and one invalid record |
| [Editor drafts](../../assets/converted/data/editor-drafts.json) | Three working copies preserved separately from the mission |

## Coordinates and model placement

All three JSON files use `schemaVersion: 1`. Positions are XYZ arrays in the original game units, with a right-handed coordinate system and positive Y pointing up. Each DirectX point `[x, y, z]` becomes `[x, y, -z]`. The conversion also swaps the reflected Z bounds of each box. The GLBs and JSON already use this convention.

The [game initialisation](../../legacy/game/Meshes%20and%20Matrices.cpp#L398-L408) sets the city scale to 1. The [game renderer](../../legacy/game/city/ddTheCity.h#L44-L53) then translates the city mesh by `[-7, -10, 10]` in DirectX space. Use `legacy.cityMeshTranslation` from the collision JSON for its converted position. The [editor](../../legacy/editor/city/ddTheCity.h#L44-L52) omitted this translation.

For a dragon, place its pivot at the sampled point and rotate the pivot along the path. The original [render order](../../legacy/game/dragon/ddDragon.h#L300-L309) applies a local offset of `[0, 0, -3]` in converted coordinates **before** scaling by 0.03. A mesh directly under the pivot can use scale 0.03 and local position `[0, 0, -0.09]`. Its collision box stays centred on the path.

## Reading the paths

Each `paths[i].segments[j]` contains four vectors in the order start, outgoing handle, incoming handle, end. Use the four vectors directly with a cubic Bézier evaluator. The [implementation](../../legacy/game/ddCurves.h#L25-L65) uses a cubic polynomial despite the original class notes describing it as quadratic.

| Path | Segments | Distance from final point to start |
| --- | ---: | ---: |
| `curve1` | 7 | 0.621 |
| `curve2` | 9 | 0.072 |
| `curve3` | 9 | 0.072 |
| `curve4` | 11 | 0.189 |

The [dragon update](../../legacy/game/dragon/ddDragon.h#L52-L104) advances the segment parameter by 0.005 per update and wraps to the next segment when it exceeds 1. All segments take approximately the same number of updates, so a dragon travels faster along longer segments. The flight JSON includes this step and the original look-ahead values of 0.05 and 0.1 for steering and banking. The exporter keeps the small loop gaps intact.

The fourth path briefly enters `flyThough` box 32 on segment 8 at approximately `u = 0.38–0.425`. The original city check runs only while a dragon is falling. A general collision check on live dragons could interrupt this route.

## Island City collision meshes

The playable [island](models.md#island-city) uses 3,680 [terrain triangles](../../assets/city/terrain.json) and 5,830 [building and bridge triangles](../../assets/city/structures.json). Both files contain local vertices and zero-based triangle indices. Apply `legacy.cityMeshTranslation` once to the vertices. The top, cliffs and underside form a closed surface. The structure meshes follow the visible walls, foundations, openings and decks. Lamps and trim are decorative.

The [mesh sweep](../../src/mesh-contact.ts) finds the first contact over each movement, including impacts between frames. It uses bounds around objects and groups of triangles to filter candidates. Touching those bounds alone causes no impact. Aurora Reach uses the same sweep with transformed instances of its structural meshes, alongside separate terrain checks.

## Reading the collision boxes

The archived conversion retains all four partitions. Use `partitions[i].boxes[j].min` and `.max` as opposite corners of a world-space, axis-aligned box. Indices start at zero. For the original collision geometry, select **only boxes with `role === "solid"`**. The original [intersection test](../../legacy/game/ddPhysics.h#L73-L90) counts touching faces as a hit.

| Partition | Records | Partition index (`baseIndex`) | Solids |
| --- | ---: | ---: | ---: |
| `ryan` | 34 | 32 | 33 |
| `mid` | 39 | 38 | 37 |
| `flyThough` | 52 | 51 | 51 |
| `other` | 16 | 0 | 15 |

The source filename spells the third partition `flyThough`. The exporter preserves this spelling and the original array order. The three roles serve different purposes.

- **solid** identifies a building, bridge or ground box. The long bridge is `ryan` index 14.
- **partition** identifies an early rejection test in the original collision code. Eighteen solids extend beyond their partition boxes. To avoid missed collisions, test all 136 solids or build new partition bounds from the union of their contents.
- **invalid** preserves `mid` index 17. Its first four source bytes are `21 00 00 00`, followed by twenty zero bytes. This gives an inverted, nearly zero X range and zero height and depth. The JSON retains the six original DirectX numbers in `sourceLimits` and orders the converted corners for inspection.

To reproduce [the v0.28 checks](../../legacy/game/city/ddTheCity.h#L67-L109), test the ground partition first and check its contents on overlap. Then select the first overlapping building partition in the order `ryan`, `mid`, `flyThough`. If one matches, check the shared bridge and the selected partition’s contents, skipping its partition box. The original loop also visited the malformed record. These rules can produce different results from testing all usable solids.

The `legacy.actorHalfExtents` values come from the [player](../../legacy/game/Spacecraft/cPlayer.h#L57-L63), [missile](../../legacy/game/Meshes%20and%20Matrices.cpp#L1905-L1913) and [dragon](../../legacy/game/dragon/ddDragon.h#L52-L61) code. The [falling dragon](../../legacy/game/dragon/ddDragon.h#L147-L156) uses a smaller box.

## Rebuilding and checking the conversion

Run from the repository root with Python 3.9 or newer. The [converter](../../tools/converters/convert_level.py) and [tests](../../tools/converters/test_level.py) use only the standard library.

```sh
python tools/converters/convert_level.py
python tools/converters/convert_level.py --check
python tools/converters/test_level.py -v
```

Each `source` path is relative to [assets/original/data](../../assets/original/data/). Every DAT begins with a signed 32-bit little-endian record count. Each curve uses 12 little-endian 32-bit floats. Each box uses six floats in the order `xMin, xMax, yMin, yMax, zMin, zMax`. The tests invert the conversion and compare all eleven files byte for byte.

The working copy `editor/curves.dat` duplicates the first dragon path. Despite its name, `editor/Copy of curves.dat` contains the first 31 boxes from the Ryan partition. The unfinished ground file contains the first four records from `other`. Loading these drafts alongside the game files would duplicate data.
