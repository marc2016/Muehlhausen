# Proposal

Issue: #42

## Why

The backend keeps saved games and the notes of admins in files. The owner wants a PostgreSQL database in a container of its own, also as the base for user accounts (#43).

## What Changes

- Saved games and notes are stored in PostgreSQL. The addresses and answers of the server stay the same.
- **BREAKING**: the backend needs a database to start. `compose.yaml` runs one as a third container.
- The tables are created and changed by numbered scripts when the backend starts.

### Assumptions (chosen without asking, easy to change)

- Files are not taken over: the game has not been hosted anywhere yet, so there are none.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `saved-games`: the server keeps them in a database.
- `admin-notes`: the server keeps them in the same database.

## Impact

- **Code**: `SaveController`, `NoteController`, `db/migration`, both compose files, the backend's Dockerfile, smoke test and CI.
- **Dependencies**: Spring JDBC, Flyway and the PostgreSQL driver.
- **Systems**: the image `postgres:18-alpine`. Backups now come from the database.
