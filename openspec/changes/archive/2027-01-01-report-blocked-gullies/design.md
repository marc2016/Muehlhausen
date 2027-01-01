# Design

## Context

Blocked gullies follow from the time alone, and vehicles can already be called along the streets to the player.

## Decisions

- **The third sweeper comes**, the one that stands near the start. The two on their round follow a timetable and would be missing there.
- **The way is that of called vehicles**, with the gully as its goal. A gully on the other side of a dead end is reached by turning round at its end, and the sweeper leaves a dead end the way it came.
- **The brushes do the work**, as for other players. If they do not quite reach the gully, it is free four seconds after the sweeper has stopped.
- **Reports are saved like freed gullies**, so that two devices of one player are merged by the same rule and each gully pays once.

## Risks

- Other players still see the gully blocked until a sweeper on its round comes by, as called vehicles exist only in the game of whoever called them. Sharing it would need the server.
