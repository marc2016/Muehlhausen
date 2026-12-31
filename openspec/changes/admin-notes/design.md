# Design

## Context

The game is played in two ways: from the two containers, and as a published artifact without a server. The artifact is private to the owner and is where the owner plays most. An artifact can declare a database that its page writes and that Claude reads.

## Decisions

**One panel, three places to keep notes.** The panel knows only `list`, `save` and `remove`. `openStore()` picks the place: the artifact's database if the page runs as an artifact, the browser's own storage if that database does not answer, and else the server. The panel says whether Claude can read the notes or whether they have to be copied.

**The button sits inside the display of the street.** Other changes put controls into the remaining corners. As part of that box it moves with it and covers nothing.

**A code instead of accounts.** The game has no accounts, and one owner does not need them. The code comes from `MUEHLHAUSEN_ADMIN_CODE` and is sent as a header with each request. It is entered once at `/#admin` and remembered by the browser. The server compares it in constant time and does not start with a code that is too short to resist guessing. Rejected: showing the button to everybody and refusing on save, because players would find a button that never works.

**One file per note.** Like saved games, notes are JSON files, so no database is needed. The id is made by the game when the note is begun, so that saving again after a lost answer does not make a second note.

**Typing must not move the player.** Phaser listens on the window and swallows W, A, S and D. The panel therefore keeps its keys, clicks and touches to itself.

## Risks

- Whoever has the code can read and delete all notes. The code can be changed by restarting the server.
- The rules of the artifact's database are set when it is published, not in this repository. `AGENTS.md` names them.
