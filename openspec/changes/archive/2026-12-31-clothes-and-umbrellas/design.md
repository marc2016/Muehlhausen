# Design

## Context

`person()` in `map/art.ts` draws players and passers-by from a `Look`. The avatar builder (#107) made top, trousers and headgear separate choices there.

## Goals / Non-Goals

**Goals:** passers-by who fit the season and the weather, drawn by the same function as the players.

**Non-Goals:** new choices in the avatar builder, umbrellas for players.

## Decisions

### More values in `Look` instead of a second way to draw

Coat, padded jacket, raincoat, hood, boots and gloves are new values of `Look`. The builder can offer them later by adding them to the end of its lists.

### Clothes are looked up, not drawn on

`wardrobe.ts` holds what each of the invented people wears in each season and returns the same object for the same clothes, because pictures are kept by that object.

### Nobody changes on the street

Whoever sets out in the rain may wear a raincoat and keeps it on until out of view. Those who are caught by the rain open an umbrella, each at another strength of the rain, or get wet.

## Risks / Trade-offs

- [More clothes mean more pictures in memory] → A picture is drawn only when somebody is seen in it.
