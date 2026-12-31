# Design

## Context

Since #157 the game asks who is signed in when saving is refused, and loads anew if it is not its own account. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** two games never mix.

**Non-Goals:** playing with two accounts in one browser at the same time.

## Decisions

### The page says whose game it shows

Only the server knows for certain who is signed in, so it compares. The header may be missing, because the version already keeps out pages from before.

## Risks / Trade-offs

- [The first tab is seen all the time] → It notices with its next saving, after up to 15 seconds; until then only the figure on the map goes on.
