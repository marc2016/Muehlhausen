# Design

## Context

The server tells the time every 20 seconds, so an open connection is never silent for long. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** the display tells the truth; the player knows what to do.

**Non-Goals:** a queue for a full village.

## Decisions

### Silence of two time messages and a little

45 seconds allow one message to be lost or late. The timer also runs while the connection is being opened, because that can hang, too.

### Ask who plays

The browser does not say why a connection was refused. If one closes before the server's greeting, the game asks `/api/account`. Only if the server answers that this player is not signed in does the page load anew. An answer 401 or 403 when saving is checked in the same way, so that no wrong answer of a proxy can make the page load again and again.

### The reason survives loading the page

A mark in the session storage makes the title open the sign-in at once and say why. Signing in removes it. The game itself stays in the browser under its account.

## Risks / Trade-offs

- [The server keeps a dead connection for up to a minute more] → After coming back, a player may see their own old figure for that long.
