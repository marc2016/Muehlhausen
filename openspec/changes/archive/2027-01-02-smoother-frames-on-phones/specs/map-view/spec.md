## MODIFIED Requirements

### Requirement: Things in front of what moves are looked up once per frame

Where the game works out which things of the map stand in front of cars, people and animals, it SHALL look up the picture of each thing at most once per frame, and SHALL remember it for a short time while the thing looks the same.

#### Scenario: Many cars beside one hedge

- **WHEN** several cars drive past the same hedge in the furthest view
- **THEN** the hedge covers each of them as before
- **AND** its picture is looked up once for the frame

#### Scenario: A house is painted

- **WHEN** the walls of a house that hides somebody get another colour
- **THEN** the house is shown in the new colour at once

## ADDED Requirements

### Requirement: New pictures do not hold up a frame

Snow on the streets that comes into view and new pictures of people and animals SHALL be made over several frames when they take longer than a small share of one. Until its picture is ready, a figure SHALL show the one before.

#### Scenario: Drive through a street in winter

- **WHEN** the player drives along a snowy street and new pieces of it come into view
- **THEN** the pieces are prepared beside the view, and no frame waits for a whole piece

#### Scenario: The village appears in winter

- **WHEN** the map opens while snow lies on the streets
- **THEN** the streets in view are white as soon as the village is seen

### Requirement: Checks ask only what is near

What is in the way of the player SHALL be looked for only among the vehicles nearby, with the same answer as if all vehicles of the map were asked.

#### Scenario: Walk past a parked car

- **WHEN** the player walks against a parked car
- **THEN** it stops them exactly as before, however many vehicles the map has
