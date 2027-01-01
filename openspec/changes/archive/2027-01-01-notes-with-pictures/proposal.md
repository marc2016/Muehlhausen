# Proposal

Issue: #494
Version: minor

## Why

Marc wrote five notes about different things, and all of them carry the same place: where the character stood when the panel was opened. So nobody can tell which cabinet, sign or level crossing is meant. Marc wants the place to be right and a screenshot with every note.

## What Changes

- Opening "Notiz" takes a picture of what the game shows. It is kept with the note.
- Tapping on the picture says which spot is meant. That spot is the place of the note, and a ring marks it in the picture.
- After a note was saved, the next one gets a picture and a place of its own.
- Through binoculars and when looking around, the place is the one in view, and no direction of the character is named.
- The list in the game and the admin area show the pictures, and a button hands all of them on with the text.
- The key that opens an app no longer writes its letter into the app's field.

### Assumptions (not yet confirmed by the owner)

- The picture shows the game without its buttons and signs.
- Without a tap, the place stays the one of the character or of the view.

## Capabilities

### Modified Capabilities

- `admin-notes`: picture and meant spot of a note, passing them on.
- `look-around`: the key of the notes works there.

## Impact

- **Game**: `frontend/src/notes/`, `MapScene.ts`, the page for notes in the admin area.
- **Server**: migration `V19__note_pictures.sql`, `NoteController`.
