# Flying with the island as the horizon

[Start the Three.js prototype](../../README.md#play-the-threejs-prototype) and select **Start flight**. Point the nose by moving the mouse. If the browser leaves the pointer visible, hold the left button and drag. Press **Enter** from the start screen for keyboard flight without capturing the mouse. On touchscreens, drag to steer and hold the on-screen thrust or brake button.

For a first pass, stay in a hover and press **P** to see the routes. Press **F** to turn towards the first dragon. Wait for its cyan marker to come into view, then hold **W** to close the distance. Tracking turns the ship and leaves thrust and obstacle avoidance to you.

## Controls

| Action | Default | Behaviour |
| --- | --- | --- |
| Aim | Mouse or arrows | Right turns right. Up raises the nose. Stop steering to hold the new direction. |
| Fly | Hold W | Reach 55 world units/s in one second. Release to coast to a hover. |
| Boost | Shift + W | Accelerate up to 110 units/s. |
| Brake | Hold S | Stop within half a second, even under boost. Braking takes priority over thrust. |
| Level | R | Ease pitch back to zero over 0.4 seconds, keeping heading. Pitch input cancels the assist. |
| Track | F | Cycle through the four dragons. Steer, level or take damage to release tracking. |
| Routes | P | Toggle the four dashed paths and arrows showing travel direction. |
| View | C | Switch between chase and first-person views while keeping direction and speed. |
| Practice fire | Left click with mouse captured, or Space | Shoot along the nose. The sight accounts for the chase camera offset. Shots stop at scenery and leave the dragons unharmed. |
| Reset | Home | Return to the island approach with 100% hull. Restart the dragons at the beginning of their paths. |
| Sound | M | Toggle the engine, practice shots and impact sounds. Sound starts off. |
| Controls | K | Pause to adjust sensitivity, invert vertical aim, change keys or turn off banking. |
| Pause | Esc | Release the mouse and clear held controls. Losing focus or mouse capture also pauses flight. |

To reassign an action, select its key in **Controls** and press a letter, number, Home or Space. K and M stay reserved. Choosing an assigned key swaps the two actions. **Reset keys** restores the defaults. Settings last until the page reloads.

## Impacts and recovery

The hull starts at **100%**. A straight hit at cruise speed costs **25 points**. Damage depends on how fast the ship is moving into the surface. A light scrape costs at least 5 points and a boosted impact costs at most 40. The red flash and hull readout show the loss. One second of protection prevents a single impact from draining the hull through repeated contact.

**Keep holding thrust after a collision.** The ship bounces off the surface and retains some speed along it. If that course would carry the ship into another obstacle within 110 units, it tests upward, level, downward and sideways exits and picks a clear course or the one with most room. The camera turns over a quarter of a second. If the hull reaches zero, select **Fly again** for a fresh approach.

The [flight simulation](../../src/flight.ts) sweeps the original player collision box against all 136 usable [city solids](level-data.md#reading-the-collision-boxes). These boxes approximate the geometry, so the visible wingtips can overlap a surface and some sloping buildings can register a hit before the nose touches the mesh. Practice shots use the rendered city mesh.

## What changed from the 2004 game

- The [original controls](../../legacy/game/Meshes%20and%20Matrices.cpp#L2734-L2792) split pitch, yaw and roll across six keys. The camera now stays upright relative to the island’s +Y axis, even underneath it. The ship banks up to 18° and levels its wings after a turn. Pitch stays within ±75°. Mouse sensitivity starts at 0.12° per captured pixel. Arrow keys turn at 90°/s.
- The [starting view](../../src/world.ts) is closer to the island at `[318, 176, 393]`. It skips the original departure and arrival sequences. The ship uses the original combat scale of 0.04. The star maps have a new planet and nebula backdrop.
- The [dragons](../../src/dragons.ts) follow all 36 original cubic Bézier segments. Their timing assumes 60 original updates per second, advancing the segment parameter by 0.3 per second. The models are displayed at 1.6 times their original scale for visibility. Each uses the recovered wing animation with a staggered start and a softened loop transition. The route coordinates remain unchanged.
- Phase 4 focuses on free flight. The original [combat mission](../original/project-report.md#actual-game-play-guide), fuel limit and dragon damage are outside this prototype.

Run `pnpm test` to check [steering, collisions and camera behaviour](../../tests/flight.test.ts) and [dragon paths and animation](../../tests/dragons.test.ts).
