# Spec Delta

## ADDED Requirements

### Requirement: Football pitches have goals

Every football pitch SHALL have a goal at both ends, in the direction of the pitch.

#### Scenario: Walk into a goal

- **WHEN** a player walks from the pitch into a goal
- **THEN** the player gets through between the posts and is stopped by the net

### Requirement: Streams have a beginning

A stream SHALL NOT begin or end on open ground: it SHALL begin at a spring, or lead through a pipe where it meets a road, unless it reaches other water or the edge of the map.

#### Scenario: Follow a stream upwards

- **WHEN** a player follows a stream up to its first point
- **THEN** there is a spring, a pipe, other water or the edge of the map
