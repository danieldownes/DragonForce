# Intro and menus

From the [Three.js prototype](../../README.md#play-the-threejs-prototype), choose **Start mission** to watch Voyager depart. **Skip intro** and **Space** go straight to the island from the logo, the menu or any point during the sequence. Watching and skipping both start the mission in chase view with full hull, 425 fuel and all dragons at the start of their routes.

| Screen | Controls |
| --- | --- |
| Dragon Software | The logo advances after 3.2 seconds. Select **Continue** or press Enter to advance immediately. |
| Main menu | Choose **Island City** or **Aurora Reach**. Tab to the level selector and use ← and → to switch. Use ↑ and ↓ to navigate the buttons and Enter to confirm. Esc replays the studio logo. |
| Launch and arrival | Space or Enter skips to flight. Esc or **Main menu** returns to the title. |
| Flight | Esc pauses. **Resume** continues the current mission. **Main menu** abandons it. See the [flight guide](flight-controls.md) for steering and combat. |
| Results | **Play again** starts a fresh mission immediately. **Main menu** or Esc returns to the title. |

**High scores** keeps the five best wins per level for this browser and site. Island City ranks by fastest time. Aurora Reach ranks victories over Vesper by patrol kills, then time. Remaining hull breaks a tie. The table shows elapsed playing time, hull, shots that brought down dragons and rams. Vesper counts as one takedown. Intro time and pauses do not count. If the browser blocks local storage, results last until reload.

## Screen artwork

![The new title illustration with Voyager and a dragon](../../assets/screens/title.png)

The [new illustrations](../../assets/screens/) were generated with OpenAI image generation using the project's own artwork and Voyager references. They retain the right-facing studio ship, the planet at sunrise, the red-winged dragon, the cockpit instruments, the fireworks and the burning city. The browser draws the slanted gold title, credits and menu labels so they remain readable at different resolutions.

Select **Classic art** on the logo, main menu or result screen to switch to the original graphics for the rest of the session. **Modern art** switches back. The [archived bitmaps](../../assets/original/artwork/) are unchanged. The browser flips them vertically to match the texture coordinates of the [Direct3D page renderer](../../legacy/game/Meshes%20and%20Matrices.cpp#L2511-L2629).

| Screen | 2004 source | Modern illustration |
| --- | --- | --- |
| Studio logo | `DragonSoftware.bmp` | [Studio](../../assets/screens/studio.png) |
| Main menu | `TitlePage.bmp` | [Title](../../assets/screens/title.png) |
| Launch | `c2.bmp` | [Cockpit](../../assets/screens/cockpit.png) |
| City saved | `win_game.bmp` | [Victory](../../assets/screens/victory.png) |
| Hull or fuel lost | `lose_game.bmp` | [Defeat](../../assets/screens/defeat.png) |

The recovered build [advanced pages with Enter](../../legacy/game/Meshes%20and%20Matrices.cpp#L2843-L2863). The [project report](../original/project-report.md#L250) describes a planned menu with Start, High Scores, Options, Credits and Exit. The port implements those choices using **Controls** for options and **Main menu** to leave a mission. The scoring rule is new. The [student credits](../history/team.md) follow the original order, with the name spellings used in the project documentation.

## How the flight sequence works

The [2004 animation script](../../legacy/game/Meshes%20and%20Matrices.cpp#L2877-L2978) uses the same clock as fuel. At the port's assumed 60 ticks per second, the [0.05-unit tick](../../legacy/game/Meshes%20and%20Matrices.cpp#L3151) gives three units per second. The [sequence clock](../../src/sequence.ts) maps those cues to 25 seconds.

| Seconds | Original clock | Action |
| --- | --- | --- |
| 0–3.33 | 0–10 | Fixed cockpit view down the launch tube as the engine starts |
| 3.33–4.33 | 10–13 | External view of the vertical lift |
| 4.33–8.33 | 13–25 | Acceleration along the flight deck |
| 8.33–13.33 | 25–40 | Reverse view of the station and passing patrol |
| 13.33–16.67 | 40–50 | Navigation cue, chase view and boost |
| 16.67–20 | 50–60 | Hyperspace |
| 20–25 | 60–75 | Approach to the city, then control passes to the pilot |

The [departure](../../src/departure.ts) and [hyperspace and arrival](../../src/intro.ts) are rendered live in Three.js using the [launch station](models.md#launch-station) and the converted `scPatrol` and `hspace` models. The camera moves, patrol trajectory and lights were adapted for the new flight controls. The approach takes the dragons through the five seconds of their routes immediately before the starting positions. Reduced motion disables the rotating tunnel, camera sweep in hyperspace and transition flashes.

## Audio and verification

Sound starts on. If the browser blocks autoplay, the game requests playback on your first click, tap or key press. Press **M** or use the speaker button to mute or unmute. The title and intro use `starsng.wav`. The engine, navigation and jump cues use `engine_startup.wav`, `R2_2.wav` and `e1.wav`. Victory plays `win_game.wav` and defeat plays `lost_game.wav`. Leaving a sequence cancels its cues.

If a dragon’s death cry is still playing when the mission ends, the result screen and its music wait until the cry finishes. After the last hit, the [camera](../../src/fall-camera.ts) follows the dragon down, keeping the ship and instruments out of view. The camera checks the predicted fall for obstructions before choosing a side. The mission clock, fuel and score stay fixed. Muting skips the wait. The [audio tests](../../tests/audio.test.ts) cover playback, interruptions and the fallback sound.

Three archived WAVs use ADPCM compression. Run `python tools/converters/convert_audio.py` to regenerate the [16-bit PCM copies](../../assets/converted/sounds/) with the Python standard library. Add `--check` to compare them byte for byte without writing. The [source recordings](../../assets/original/sounds/) remain unchanged.

Run `pnpm test` for [scene timing, credits and score checks](../../tests/sequence.test.ts) and the [dragon handover test](../../tests/dragons.test.ts). Run `pnpm run build` and `pnpm preview` to inspect the production version.
