# Design

## Context

The Taler of a player are not stored. The game calculates them from what is in the saved game, which belongs to the game: the server only keeps it. An open game would overwrite whatever the server changed in it.

## Decisions

### The server counts all gifts of an account

The account gets a number that only grows: all Taler ever given. The server tells it when a player connects and after each gift. The game keeps the highest number it heard in the saved game and adds it to the balance. So a gift counts once, however often it is told, on however many devices, and also if the player was away when it was given. A list of open gifts would need a confirmation from the game and could count twice.

### It belongs to the account

A game loaded with an old code replaces the saved game, but not the gifts.

## Risks

- If only the WebSocket is blocked, the gift arrives once it works again.
- Taler cannot be taken back, because the number only grows.
