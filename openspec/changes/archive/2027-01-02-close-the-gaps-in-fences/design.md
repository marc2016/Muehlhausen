# Design

## Shut every square metre that the line touches

The squares are found by walking along the line from one to the next, so that two in a row always share a side. Exact lines, as handrails have them, would take a list per square metre for five thousand fences and slow down the start. The places where people and animals ask `built` stay right as well.

## Openings are planned, not calculated

The ground that one reaches on foot from the start was compared before and after. Each closed place of 25 m² or more, and each smaller one with a door, a shed or bins, got an opening where its fence is thinnest and both sides are free. They are listed in `source/openings.json` and cut last, so that nothing else on the map moves.

Strips between a fence and a stream, a railing or the motorway stay closed: nobody has anything to do there. So do the walls and rails of roads and bridges.

Rejected: a gate that opens. Nobody asked for it, and the gardens have had open fronts so far.
