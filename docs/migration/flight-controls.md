# Flying with the island as the horizon

**Proposal for the playable prototype.** Phase 3 provides the assets. These controls and tuning values still need playtesting.

Move the mouse to point the nose at a dragon. Stop moving the mouse and the ship holds that aim. The wings ease back to level after a turn, even while climbing or diving. The player can hover to line up a shot or fly through the city without managing roll.

The [original controls](../../legacy/game/Meshes%20and%20Matrices.cpp#L2734-L2792) split pitch, yaw and roll across six keys. Roll direction depended on the camera view. The new scheme gives both views the same steering and keeps the [mission](../original/project-report.md#actual-game-play-guide) intact.

## Proposed bindings

| Action | Default | Behaviour |
| --- | --- | --- |
| Aim | Mouse or arrow keys | Right turns right. Up raises the nose. Releasing the arrows stops turning. |
| Fly | Hold W | Accelerate along the nose to 55 world units/s. Release to ease to a hover. |
| Brake | Hold S | Stop within 0.5 s from full speed. Braking takes priority over thrust and never engages reverse. |
| Level | R | Ease pitch to zero over about 0.4 s, keeping heading. New pitch input cancels the assist. |
| Fire | Left click or Space | Fire along the ship’s current forward axis. |
| Change view | C | Toggle between chase view and cockpit. Preserve heading, aim and speed. |
| Pause | Escape | Release the pointer and clear held inputs. Pause automatically when the window loses focus or pointer lock ends. |

Click **Fly** to capture the pointer. Ignore the activation click for weapons. Support keyboard-only play without capture, remappable keys, adjustable sensitivity, inverted vertical aim and a setting to disable visual banking.

## Keeping the island upright

- Use the island’s fixed **+Y** axis for up, including below the island and beyond its edges. Yaw around that axis, then pitch around the ship’s horizontal right axis. Clamp pitch to ±75° to keep the horizon stable. Keep the chosen pitch until the player changes it or presses R.
- Apply relative mouse movement once at an initial 0.12° per input pixel. Use elapsed time for keyboard steering (90°/s), thrust and braking. Start with 1 s to reach full speed and 1 s to coast to rest. On either stop, set speed to exactly zero.
- Derive movement, camera and firing direction from one unbanked pose with local forward **−Z**. Bank only the ship model into turns by up to 18°. Ease it back within 0.5 s. Keep the camera level and project the weapon’s first hit onto the HUD so the chase reticle accounts for the camera offset.
- The [converted player mesh](../../assets/converted/models/sc20.glb) faces +Z. Apply a half-turn around Y and the [original 0.04 scale](../../legacy/game/Meshes%20and%20Matrices.cpp#L2313-L2318) once on the visual child. At [mission entry](../../legacy/game/Meshes%20and%20Matrices.cpp#L2951-L2959), face from `[0, 10, -1300]` toward the island along world +Z. Blend out of the arrival sequence before handing over control.

## Playtest checks

1. Circle the island, pass underneath and climb past a tower. The horizon stays upright. Levelling preserves the compass heading.
2. Hover, aim at a dragon, change views and fire. The projected impact agrees with the shot in both views.
3. Replay the same input at 30, 60 and 144 frames per second. Compare final heading and stopping distance. Pause mid-turn, then resume without a jump, stuck thrust or accidental shot.
