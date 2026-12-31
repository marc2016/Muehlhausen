# Design

## Context

Each browser keeps a copy of the game and sends it at most every 15 seconds and when the page is hidden. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** no device or tab removes progress of another; the server still does not know what a game consists of.

**Non-Goals:** news from the other device while both pages are seen and nobody saves; one shared figure on two devices.

## Decisions

### The server compares versions, the game merges

The server only checks a number, in the same statement that stores the game, so of two devices saving at once one gets through. Merging needs to know what the parts mean, and that belongs to the game. The version is a header of its own and no `ETag`, because proxies that compress answers change or drop that.

### Three copies instead of two

Two copies do not tell whether food was eaten here or gathered there. So the browser also keeps the last copy that both had (`base`) and adds only what changed since. Without that copy, as for games from before, the larger number and all finds count.

### Answers that never come

When a page is closed, its last message arrives but nobody hears the answer. The change would then count twice. So a game carries the last revision of each visit (`devices`, the last 20), and the browser keeps what it sent without an answer. If the server's copy names it, that is the base.

### Every part has a rule

`RULES` in `play/merge.ts` has one entry for each part of `Game`; without one, the type check fails. Parts that a page does not know, because it is older than the one that wrote them, stay as they are.

### Two tabs of one browser

They share one place in the browser. Each tab adds finds and errands that another wrote there and did not send yet.

## Risks / Trade-offs

- [Two tabs, both without a connection, and one is closed] → Its catches, food, firewood and purchases since the last sending are lost; finds and errands are not.
- [The database is restored from a backup] → The version is lower than the one the browser knows, so no base counts and the browser brings back what it has.
- [A page that was open during the update] → Its game is not stored on the server until it is loaded anew.
