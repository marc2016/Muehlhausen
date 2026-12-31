# Design

## Context

All players share one WebSocket connection to `Village`, which knows the account of each. Moderators can already block accounts, and an admin log says who did it.

## Decisions

### Messages of their own

| From   | Message                                   | Meaning                                            |
| ------ | ----------------------------------------- | -------------------------------------------------- |
| Game   | `say` with `text`                         | The player writes                                  |
| Server | `said` with `account`, `name` and `text`  | Goes to everybody, the writer included             |
| Server | `unsaid` with `reason` and `minutes`      | Only to the writer: too fast (`fast`) or `muted`   |
| Server | `hush` with `account`                     | Remove what this player wrote                      |

Positions and looks stay as they are, so older games ignore the new messages. The nickname travels with each message, because the writer may be gone when it is read. The number of the account does too: hiding and muting must hold after a new connection and a new name. It gives no access to anything.

### The server decides

It checks the pace for each account, not for each connection, since an account can play on five devices. It reads the name and the mute from the database for each message, so a mute counts at once. It cleans the text: line breaks and control characters become spaces, invisible formatting characters go (they can turn the direction of a line round), and towers of accents are cut. Only then it checks that something is left.

### Plain text

The game puts messages into the page with `textContent` only. Links are not clickable.

### Nothing is kept

No table for messages and no line in the server's log. Only the end of a mute is stored, as a column of the account. The admin log says who muted whom and for how long. Reports are therefore not possible afterwards; moderators act on what they see.

### Little on the screen

Phones get no permanent button, as in the capability `small-screens`: a tile in the menu, and the last message for some seconds at the place for texts. Texts of the game go first there. The panel stands at the top, because the keyboard covers the lower half.

## Risks

- Insults of a new account are seen until somebody acts. Players can hide the writer at once; moderators can mute, block or stop registering.
