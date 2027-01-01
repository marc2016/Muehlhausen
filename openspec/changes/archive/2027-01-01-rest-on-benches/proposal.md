# Proposal

Issue: #448

## Why

Whoever sits on a bench only sits there. The owner wants small animations: the character takes out a book and begins to read, and after a while nods off for a moment.

## What Changes

- After ten seconds on a bench the character takes out a book and reads. Its pages turn.
- After a while the character nods off for twelve seconds, with the book on the lap, and then reads on.
- The button "Lesen" takes the book out at once, "Weglegen" puts it away. Without a book the character nods off too.
- The other players see it.

### Assumptions (not yet confirmed by the owner)

- It begins by itself; the button is only a shortcut.
- Reading and sleeping have no effect on the game, and the book is no thing in the bag.
- Only on the benches outside, not on chairs in houses, in the pub or at a campfire.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `benches`: reading and nodding off.

## Impact

- **Code**: new `frontend/src/map/pastime.ts` and `pastimeArt.ts`, closed eyes and bent arms in `art.ts`, buttons in `MapScene.ts`. The server stays as it is.
