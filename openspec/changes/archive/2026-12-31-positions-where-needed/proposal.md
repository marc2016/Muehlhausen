# Proposal

Issue: #319

## Why

Ten times a second the server sent every player the list of all players as soon as one of them had moved, wherever on the map that was. With the 50 players the server allows, each game would read and work through some 100 KB a second, nearly all of it about players it cannot see.

## What Changes

- The server still sends the whole list, so the games need no change and old and new fit together. But a player gets it at once only if the change concerns them: somebody came or left, or somebody within 500 metres of them changed, themselves included.
- What happens further away is told after one second at the latest. That is enough for the map of the village and the friends on it.

With players spread over the village this cuts the messages to about a tenth; players who are together hear of each other as often as before.

### Left out

- Sending only the players who changed, or leaving out fields that did not change, would save more but needs a new message that every game must understand. Not needed at the number of players there are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `multiplayer`: what happens far from a player is told less often.

## Impact

- **Code**: `backend/src/main/java/app/muehlhausen/Village.java` and its test. No change to the messages or to the frontend.
