# Design

## Context

The backend is Spring Boot with one endpoint, the frontend is Phaser with a `MapScene` that moves the player locally. nginx forwards `/api/`, but without the upgrade to WebSocket. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** see others move smoothly; keep playing without a server; a small protocol that later changes can extend.

**Non-Goals:** accounts, names, chat, saved games, several servers for one village, protection against cheating, vehicles of others (they come with #6).

## Decisions

### Plain WebSocket with small JSON messages

| Direction        | Message                                                              |
| ---------------- | -------------------------------------------------------------------- |
| Server to client | `{"type":"welcome","id":7}` once                                     |
| Client to server | `{"type":"move","x":6928,"y":6232,"side":0}`                         |
| Server to client | `{"type":"players","players":[{"id":7,"x":6928,"y":6232,"side":0}]}` |

Positions are in the map's units. STOMP and Socket.IO would add a protocol layer and a library for features that are not needed. Clients ignore message types they do not know, so that later changes can add some.

### The client says where it is

The server knows no map, so it cannot check walls. It only accepts finite positions in a plausible range. A cheater could walk through walls, which harms nobody as long as there is nothing to win. Moving the simulation to the server would mean a second implementation of the map in Java.

### Whole list, ten times a second, only when something changed

One list for everybody is written once per tick and needs no bookkeeping about who knows what. With 50 players it is about 25 KB a second per player. A player who left is simply missing from the next list. A slow connection gets a limited buffer and is closed when it overflows, so it cannot hold up the others.

### Shown slightly in the past

The game shows others 150 ms late and moves them evenly between the last two positions, so that ten messages a second look smooth. Whether the legs move follows from the shown movement, so it needs no message.

### Clothes follow from the number

Every client picks the look of another player from that player's id, so all see the same person alike. The player's own look is not in that list, so everyone can always tell which figure is their own.

### Dead connections

The server pings every 20 seconds and closes connections that were silent for 60. Browsers answer pings on their own, even in a background tab. The pings also keep the connection below the timeouts of proxies. The client reconnects after 1, 2, 4, ... at most 30 seconds.

### Any origin may connect

Spring's check of the origin compares the scheme too, which is wrong behind a proxy that ends TLS. There is no login and no cookie that a foreign page could misuse, so the check would protect nothing. The change that adds accounts must add it.

## Risks / Trade-offs

- [A restart of the server forgets everybody] → Clients reconnect and send their position again.
- [One process holds all players] → Enough for one village; several servers would need a shared store.
- [Anybody can fill the 50 places] → The limit protects the server; the game stays playable alone.
