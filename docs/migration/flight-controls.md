# Flying with the island as the horizon

[Start the Three.js prototype](../../README.md#play-the-threejs-prototype) and select **Start mission** to watch the [launch sequence](intro.md). Choose **Skip intro** to fly immediately. Point the nose by moving the mouse. If the browser leaves the pointer visible, hold the left button and drag. Press **Space** from the menu for keyboard flight without capturing the mouse. On touchscreens, drag to steer and hold the on-screen thrust or brake button.

On **Island City**, stay in a hover and press **P** to see the routes. Press **F** to turn towards the first dragon. Wait for its cyan marker to come into view, then hold **W** to close the distance. Tracking turns the ship and leaves thrust and obstacle avoidance to you.

## Aurora Reach

Choose **02 Aurora Reach** for a single eastbound flight along a 5,200-unit island. Two dragons patrol each district. Each one you shoot or ram improves your score. The ship keeps going if one gets away.

The [flight controller](../../src/reach-flight.ts) starts at 86 units/s. Pan across the valley using the mouse, a drag or the arrow keys. **W** speeds up, **Shift + W** boosts and **S** slows down. **R** brings you back towards the middle of the valley. The central course clears all three bridges. A collision damages the ship and deflects it towards an open lane.

Press **F** to lock the cannon onto a target ahead. Hold **Space** or the captured left mouse button to fire. You can pan while locked. Use **F** again for the next target or **R** to release the lock.

| District | What to watch for |
| --- | --- |
| Brightwater Gate | One patrol drops under the gate and swings out past the landing pads. The other climbs above the span. |
| Sunforge | One dragon dives into the valley between the orange reactors while its partner circles the north bank. |
| Meridian | Look for a figure eight that crosses below and above the bridge. The second patrol stays south of the towers. |
| Glass Gardens | A low, winding pass follows the river. The higher dragon banks over the domes. |
| Halo Citadel | A low patrol runs through the central opening. The other dives beyond the cliffs and returns through the north ring. |

The radar shows nearby banks and district footprints. Small amber marks at the rim indicate distant dragons. The selected target turns cyan. Press **P** to see the [patrols](../../src/reach-paths.ts), which use matched Bézier tangents at every join. The [terrain](../../src/reach-terrain.ts) uses stepped collision boxes for the riverbed, slopes and cliffs. The jagged mountain ridges have their own collision boxes. Small rocks and vegetation are decorative. The [city](../../src/reach-city.ts) uses the structural meshes of the towers, domes, bridges and rings for collision.

**Vesper** dives into view beyond Halo Citadel. The ship slows automatically. Lock the cannon with **F** and keep firing. When Vesper's mouth glows, get ready to move sideways or vertically. A fireball costs 25 hull. Vesper takes 15 hits and fires more frequently with six health segments remaining. Defeating the boss wins the mission. The leaderboard ranks wins by patrol kills, then time and hull.

The [route checks](../../tests/reach.test.ts) sample each curve for clearance. The [flight tests](../../tests/reach-flight.test.ts) include a full run that intentionally misses every patrol and beats Vesper within the original fuel limit.

## Mission rules

**Clear the four dragons on Island City or defeat Vesper on Aurora Reach.** A single hit takes a regular dragon down. The count changes immediately, its marker and route disappear, and its body tumbles until it hits the city or falls away into space. You win on the final hit if you still have hull and fuel. Choose **Play again** after a win or loss to start a fresh mission.

**Fuel lasts about 2 minutes 22 seconds.** The original [fuel gauge](../../legacy/game/Meshes%20and%20Matrices.cpp#L2375) subtracts the game clock from 500. The [arrival sequence](../../legacy/game/Meshes%20and%20Matrices.cpp#L2965-L2977) unlocks the controls at 75. Watching or skipping the sequence leaves you with **425**. The original [clock](../../legacy/game/Meshes%20and%20Matrices.cpp#L3151) advances by 0.05 per rendered frame. The port assumes 60 updates per second, so 8,500 playable ticks consume 3 fuel units per second regardless of display refresh rate. Hovering, boosting and firing all burn fuel at the same rate. The start screen and pause menu use none. A warning appears with 30 seconds left.

**Line up a shot.** The sight turns amber when the dragon’s current velocity suggests a hit. A turn can still take it out of the line of fire. The blue arc tracks the cannon’s cycle. The [original cannon](../../legacy/game/Meshes%20and%20Matrices.cpp#L2170-L2238) launches one round at a time in the direction the ship faces. Each tick adds 0.1 times the squared tick number to the distance travelled. An unobstructed shot covers 2,214 units in 40 ticks, then the weapon resets for one tick. A shot can hit several dragons in line, but a city collision stops the round.

**Ram a dragon.** Aim at its body and keep thrusting. Contact costs no hull, even when boosting. Dodge the buildings behind it. The original [ram check](../../legacy/game/Meshes%20and%20Matrices.cpp#L2121-L2126) passed the player box without translating it to the craft. The port uses the moving ship’s position so the [documented tactic](../original/project-report.md#actual-game-play-guide) works. The original [dragon hit routine](../../legacy/game/dragon/ddDragon.h#L105-L163) takes the dragon out of play on the first hit.

## Controls

These are the Island City controls. The [Aurora Reach](#aurora-reach) section above covers its changes to movement and targeting.

| Action | Default | Behaviour |
| --- | --- | --- |
| Aim | Mouse or arrows | Right turns right. Up raises the nose. Stop steering to hold the new direction. |
| Fly | Hold W | Reach 55 world units/s in one second. Release to coast to a hover. |
| Boost | Shift + W | Accelerate up to 110 units/s. |
| Brake | Hold S | Stop within half a second, even under boost. Braking takes priority over thrust. |
| Level | R | Ease pitch back to zero over 0.4 seconds, keeping heading. Pitch input cancels the assist. |
| Track | F | Cycle through surviving dragons. Steer, level or take damage to release tracking. |
| Routes | P | Toggle the remaining dashed paths and arrows showing travel direction. |
| View | C | Switch between chase and first-person views while keeping direction and speed. |
| Fire | Left click or Space | Hold Space for repeat fire. With mouse capture, holding the left button also repeats. Without capture, click once to shoot or drag to steer. |
| Restart | Home | Restore hull, fuel, all dragons and the initial approach. |
| Sound | M | Toggle music, engine and weapon sounds, collisions, dragon cries and mission cues. Sound starts on. |
| Controls | K | Pause to adjust sensitivity, invert vertical aim, change keys or turn off banking. |
| Pause | Esc | Release the mouse and clear held controls. Losing focus or mouse capture also pauses flight. Choose **Main menu** to abandon a paused mission. |

To reassign an action, select its key in **Controls** and press a letter, number, Home or Space. K and M stay reserved. Choosing an assigned key swaps the two actions. **Reset keys** restores the defaults. Settings last until the page reloads.

## Impacts and recovery

The hull starts at **100%**. A straight hit at cruise speed costs **25 points**. Damage depends on how fast the ship is moving into the surface. A light scrape costs at least 5 points and a boosted impact costs at most 40. The red flash and hull readout show the loss. One second of protection prevents a single impact from draining the hull through repeated contact.

**Keep holding thrust after a collision.** The ship bounces off the surface and retains some speed along it. If that course would carry the ship into another obstacle within 110 units, it tests upward, level, downward and sideways exits and picks a clear course or the one with most room. The camera turns over a quarter of a second. If the hull reaches zero, select **Play again** for a fresh approach.

On Island City the [flight simulation](../../src/flight.ts) sweeps the ship’s collision box against the [terrain and structure meshes](level-data.md#island-city-collision-meshes). Bounces follow the surface, including sloping walls, bridge decks, cliffs and the underside of the island. The ship’s wingtips extend beyond its collision box.

[Collision checks](../../src/collision.ts) also sweep the weapon and moving dragon boxes to catch hits between updates. The live dragon box extends 7 units from the centre on each axis, the player box 2 and the missile box 1. Aim for the body, since the visible wings extend past that box.

## What changed from the 2004 game

- The [original controls](../../legacy/game/Meshes%20and%20Matrices.cpp#L2734-L2792) split pitch, yaw and roll across six keys. The camera now stays upright relative to the island’s +Y axis, even underneath it. The ship banks up to 18° and levels its wings after a turn. Pitch stays within ±75°. Mouse sensitivity starts at 0.12° per captured pixel. Arrow keys turn at 90°/s.
- The [starting view](../../src/flight.ts) is closer to the island at `[318, 176, 393]`. The new arrival camera settles into that same chase view after the station departure and hyperspace jump. The ship uses the original combat scale of 0.04. The star maps have a new planet and nebula backdrop.
- On Island City the [dragons](../../src/dragons.ts) follow all 36 original cubic Bézier segments. Their timing assumes 60 original updates per second, advancing the segment parameter by 0.3 per second. The models are displayed at 1.6 times their original scale for visibility. Each uses the recovered wing animation with a staggered start and a softened loop transition. The route coordinates remain unchanged.
- The [mission simulation](../../src/mission.ts) gives fuel and hull loss priority over a simultaneous final hit, matching the [original outcome checks](../../legacy/game/Meshes%20and%20Matrices.cpp#L2390-L2421). New guidance includes an amber sight, route display, optional tracking and a little lead for ramming. The [audio effects](../../src/audio.ts) use the recovered pulse, wall impact, collision and dragon cry samples alongside [Tim Verberne’s spacecraft engine loop](../../assets/audio/README.md) and generated mission tones.

Run `pnpm test` to check [steering, collisions and camera behaviour](../../tests/flight.test.ts), [projectile collisions](../../tests/collision.test.ts), [dragon paths and animation](../../tests/dragons.test.ts) and [mission rules](../../tests/mission.test.ts).
