# Proposal

Issue: #32

## Why

The owner checks the village by walking through it, mostly on a phone, and wants to say what is missing at the very spot. Today that means leaving the game and describing the place in the chat, where "the fence by the third house" is hard to find again.

## What Changes

- Admins see a button "Notiz" below the name of the street. It opens a panel with a text field. A saved note keeps its place on the map, the street, the way the player faces, the time and the version of the game.
- The panel lists the open notes. Each can be deleted, and all can be copied as text.
- In the published preview, which runs without the game server, notes go to the database of the artifact, where Claude can read them. If that is not available, they stay on the device and can be copied into the chat.
- With the server, notes are kept by the backend. Only whoever knows the admin code, set by whoever runs the server, can write, read and delete them.
- `AGENTS.md` says how an agent fetches the notes and turns them into issues.

### Assumptions (not yet confirmed by the owner)

- An admin proves it with one shared code from the environment of the server, as there are no accounts. Without a code the server takes no notes.
- A note is deleted once it has become an issue, so the list shows what nobody has picked up yet.
- Notes hold text only, no picture.

## Capabilities

### New Capabilities

- `admin-notes`: writing notes at a place in the village, who may do it, where they are kept and how they are read.

### Modified Capabilities

None.

## Impact

- **Code**: adds `frontend/src/notes/` and `NoteController` in the backend; a few lines in `MapScene.ts`.
- **Operation**: new variable `MUEHLHAUSEN_ADMIN_CODE`; the backend container needs a volume under `/data`.
- **Other work**: the inside of houses (#13) is a scene of its own, so notes cannot be written there until it opens the same panel.
