# Proposal

Issue: #592
Version: minor

## Why

There is food in the shops, at the farm, in the pub and at the camp, but no reason to eat. The owner wants to see how hungry the character is.

## What Changes

- Five pretzels under the mini map show how full the character is. They disappear by halves while one plays.
- After 45 minutes of play the character is hungry and can sprint only half as long, until it eats something. Nothing worse happens.
- Food fills pretzels: a small thing one, bread and the like two, meals three or four, a drink half of one.
- The hunger is kept in the saved game.

The owner chose the row of pretzels and the shorter sprint from pictures.

### Assumptions (not yet confirmed by the owner)

- The 45 minutes and how much each food fills.
- Any food ends the hunger at once; a drink alone does not.
- Time counts only while playing in the village or in houses, not during a dive.
- On phones the row can be hidden in the options, like the mini map.

## Capabilities

### New Capabilities

- `hunger`: how the character gets hungry, and what eating does.

### Modified Capabilities

- `small-screens`: the row is one more display.
- `sprinting`: hungry players sprint half as long.

## Impact

- **Frontend**: `play/hunger.ts`, `play/pretzels.ts`, `play.ts`, `hud.ts`, `stamina.ts`, `camping.ts`, `merge.ts`, `style.css`.
- **Backend**: none; the server keeps saved games as they are.
