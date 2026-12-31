# Design

## Context

`build_map.py` draws lots in fixed orders, so anything new in the middle moves trees and houses of the village. Another change makes the map larger at the same time (#277).

## Goals / Non-Goals

**Goals:** every way out of the map is closed with a visible reason, also after the map has grown.

**Non-Goals:** a wall around the map, jobs at the building sites, the site at Lünern.

## Decisions

### The builder finds the ways at the rim

It looks where the finished picture of the roads touches the rim and follows each way inwards. A way is closed some metres inside, or nearer to the rim where a junction would be in the way. A table names what stands at the known streets; the others take turns by their class. This is the last step, so nothing else moves. What stands in the closed end or would hide it is taken away.

### Things, fences and people are data

`closures` says where a way ends and in which direction, `works` lists the things and `guards` the people. The boards and tapes are fences like the others, but block along their exact line, as the rails of bridges do, so that no car gets through.

### Streets are cut in the nets

Cars, buses, passers-by and ploughs follow nets made of the street lines. `closures.ts` cuts the lines in front of a closed place. Cars never enter dead ends, and the ploughs turn round there.

## Risks / Trade-offs

- [Both this change and #277 rebuild the map] → Whoever merges second builds it again; the steps do not depend on each other.
- [Cars no longer come from outside] → They still appear and disappear out of sight, as elsewhere.
