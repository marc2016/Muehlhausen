# Design

## Context

Pitches lie at any angle. The art shows upright things from the front, with one metre of height drawn like one metre of ground.

## Goals / Non-Goals

**Goals:** goals that fit the pitches; no stream that begins or ends without a reason.

**Non-Goals:** playing football; nets and hoops for the other sports grounds.

## Decisions

### Goals are drawn for their direction

A goal is a frame of posts, bar and net in three dimensions, projected like everything else. One drawing therefore fits every angle. The mouth is open and the net stops the player. Where the goals stand is not in OpenStreetMap; it follows from the outline of the pitch.

### Springs and pipes follow from the data

OpenStreetMap draws streams in the direction of flow. A first point without other water nearby and more than eight metres from a road becomes a spring, any other loose end a pipe. Which of them really are springs is not known. The other side of a pipe is not drawn if the data does not have it.

## Risks / Trade-offs

- [A ditch that only collects rain also begins at a spring] → It is one place, and it looks more plausible than water out of nowhere.
