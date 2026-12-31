# Proposal

Issue: #88

## Why

The owner wants to see as an admin how well the game runs: the frame rate, and where there might be problems. So far nobody can tell why it stutters on a device, or whether it does.

## What Changes

- Admins get a button "Debug" beside "Notiz". It opens a small display above the map, which stays open while they play.
- It shows the frames per second and the longest frame of the last seconds, and says in plain German what may be wrong and what causes it.
- Unfolded, it shows the figures: how long each part of a frame takes, the streets where the game stuttered, how much is in the scene, the graphics, the connection and errors of the program.
- All of it can be copied as text, to send it to Claude.

### Assumptions (not yet confirmed by the owner)

- The display shows the device it runs on, not the load of the server or the devices of other players.
- The limits from which something counts as a problem are set by judgement.

## Capabilities

### New Capabilities

- `debug-display`: what admins see about how the game runs.

### Modified Capabilities

None.

## Impact

- **Code**: new folder `frontend/src/debug/`, marks between the parts of a frame in `MapScene.ts`, a count in `textures.ts`, the button beside that for notes. The server stays as it is.
