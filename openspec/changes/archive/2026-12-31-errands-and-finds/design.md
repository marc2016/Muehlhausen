# Design

## Context

`MapScene` moves the player and shows what `GameMap.view` returns. Cars (#6) and houses (#13) change the same scene in parallel, so this change stays in a folder of its own and hooks into the scene in a few places. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** something to do that uses the real village; works alone, offline and on a phone; nothing is lost between visits.

**Non-Goals:** money, trading, time limits, shared errands, protection against cheating, accounts.

## Decisions

### Places follow from the map

No list of places is kept. The place of each find and each errand is computed from its number and the map, so all players get the same, and a rebuilt map moves the places without breaking saved games. A find lies beside a street, and the straight way from the street to it must be free, so it can always be reached.

### No key to press

Finds are picked up by touching them and errands are delivered by coming to the door, which works with keyboard and touch alike. Only accepting an errand needs a button (or Enter), so that nobody gets one by accident. The key E and going through doors stay free for cars and houses.

### The bag is HTML

Like the rest of the display it lies above the canvas. Text stays selectable, which the code needs, and buttons work with keyboard and screen reader.

### One secret code instead of an account

The browser makes a random code of 16 characters (80 bits). Whoever knows it has the game. It is sent in the header `Save-Code`, because addresses end up in log files, and the server stores the game under the SHA-256 of the code, so the stored files do not reveal codes. Alternative: accounts, which need passwords or mail and data protection rules for one saved position.

### Files instead of a database

A saved game is a JSON object below 16 KB that is only read and written whole. The server keeps one file each and never looks inside. The number of files is limited, because anybody can make one. A database comes when something has to be searched.

### Browser first, then server

The browser's copy is used at once, so the game starts without a server. Each save raises a counter, and at the start the copy with the higher counter wins. If a game is played offline on two devices, the one played less is lost.

## Risks / Trade-offs

- [Whoever loses the code and the browser's data loses the game] → The bag shows the code and says what it is for.
- [Without a volume, saved games vanish with the container] → `compose.yaml` has one, and the browser's copy is sent again.
