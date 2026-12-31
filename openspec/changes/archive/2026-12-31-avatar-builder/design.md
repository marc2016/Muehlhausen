# Design

## Context

Figures are drawn in code from a `Look`. The admin area (#102) and passkeys change the sign-in at the same time. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** independent of how somebody signs in, usable on the smallest phones, new parts without a change of the server.

**Non-Goals:** other body shapes, clothes to find or buy, avatars for passers-by.

## Decisions

### A step of its own, not more fields in the form

Whoever is signed in and has no avatar gets the builder before the map. So every way to sign in leads there, and the form stays short.

### An avatar is a few named numbers

Each number picks an entry of a list in the game, such as a colour. The server only checks that they are short names with small numbers, as it does with vehicles. The game replaces what it does not know with the default, so older and newer versions understand each other. Lists therefore only grow at their end.

### Avatars travel apart from positions

Positions go to everybody ten times a second. What people look like is a message of its own, sent when somebody comes, goes or changes.

### Vehicles take the colours only

In a car hardly more than a head is seen. Skin, hair, clothes and scarf give the colours, and a hat colours the top of the head.

## Risks / Trade-offs

- [Two players can look the same] → Accepted; there are far more combinations than players.
- [The server cannot be reached when the avatar is asked for] → The browser remembers the last one, and the builder does not open.
