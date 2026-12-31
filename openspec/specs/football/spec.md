# football Specification

## Purpose

Players kick footballs around together: on the pitches of the village, and anywhere else with one from the bag.

## Requirements

### Requirement: Kick a ball

A ball SHALL roll ahead of a player who walks into it. Beside a ball the game SHALL offer a button and a key that shoot it in the direction in which the player walks or, standing still, looks. A shot while sprinting SHALL go further.

#### Scenario: Dribble

- **WHEN** a player walks into a ball
- **THEN** the ball rolls ahead in about the same direction and stays within reach

#### Scenario: Shoot

- **WHEN** a player stands beside a ball, looks to the right and presses the button
- **THEN** the ball flies to the right, bounces and rolls out

### Requirement: Balls stay in the village

A ball SHALL bounce off whatever stops a player, such as fences, houses, water and parked vehicles. The vehicle a player drives SHALL push it. A ball that nobody has touched for 15 minutes SHALL go back to its pitch or, if it is a player's own, disappear.

#### Scenario: Against a wall

- **WHEN** a ball rolls against a wall
- **THEN** it comes back more slowly

### Requirement: Footballs on the pitches

A ball SHALL lie in the middle of each football pitch until somebody kicks it.

#### Scenario: Come to the pitch

- **WHEN** a player comes to a football pitch on which nobody has played
- **THEN** a ball lies in its middle

### Requirement: Goals

A ball that crosses the line between the posts SHALL count as a goal: players nearby hear cheering and read who scored. After three seconds the ball SHALL lie on the penalty spot in front of that goal.

#### Scenario: Score

- **WHEN** a player shoots the ball into a goal
- **THEN** the game says "Tor!" and soon the ball lies on the penalty spot
