## ADDED Requirements

### Requirement: View widens with the speed

While the player drives, the view SHALL widen gradually as the vehicle gets faster and SHALL narrow again, more slowly, as it gets slower. It SHALL start from the step the player chose and SHALL NOT go beyond the furthest step.

#### Scenario: Drive off

- **WHEN** the player speeds up in a car
- **THEN** the view glides out and shows more of the way ahead

#### Scenario: Slow down

- **WHEN** the vehicle stops or the player gets out
- **THEN** the view glides back to the step the player chose

#### Scenario: On foot

- **WHEN** the player walks or sprints
- **THEN** the view keeps its width

## MODIFIED Requirements

### Requirement: Pixels stay sharp

At every step one pixel of the picture SHALL cover a whole number of pixels of the screen, and all pixels SHALL have the same size. While the view is widened by the speed, the edges of the pixels SHALL be smoothed instead, so that they do not flicker.

#### Scenario: Zoom out on a phone

- **WHEN** a player with a high-resolution screen zooms out
- **THEN** no part of the map is blurred

#### Scenario: Stop after a fast drive

- **WHEN** the view is back at the step the player chose
- **THEN** the pixels are as sharp as before the drive
