# Design

## Context

The space bar already makes the skateboard jump and helicopters take off. The server passes on where a player is; it does not simulate anything.

## Goals / Non-Goals

**Goals:** a jump that feels immediate, on a computer and on a phone, and that others see.

**Non-Goals:** jumping over obstacles, onto things or into water.

## Decisions

### The jump is only a height

The character's place on the map goes on as before, and the picture is drawn higher, with a shadow left on the ground. So nobody can land in a hedge or in a closed garden, and collisions, saved games and doors stay as they are.

### Others get a flag, not the height

Positions are sent ten times a second, too rarely for a smooth curve of half a second. The message only says that the player is in the air, and each game draws the whole jump on its own when that begins. After landing there is a short pause before the next jump, long enough for one message without the flag, so that two jumps in a row are seen as two.

### B jumps on touch screens

On foot A is for whatever can be done at the place, so its meaning changes while walking. B was free on foot except for declining an errand, so B always jumps, and the thumb finds it without looking. While a villager asks for help, B declines and the character does not jump.

## Risks / Trade-offs

- [On the skateboard the jump is on A, on foot on B] → On vehicles B already gets out; each button says what it does.
- [A game that was loaded before the update meets a new server or the other way round] → The field is optional, and both sides ignore fields they do not know.
