## ADDED Requirements

### Requirement: The game keeps its pace with few frames

The game SHALL move everything by the time that a frame really took, from the first frame on and also while its window does not have the focus. One frame SHALL count for a tenth of a second at most, so that nothing jumps after a pause.

#### Scenario: Slow phone right after the start

- **WHEN** the game shows twelve frames in a second and the player walks as soon as the village appears
- **THEN** the character gets as far in a second as on a fast device

#### Scenario: Pause of the browser

- **WHEN** a single frame takes two seconds
- **THEN** the character moves on by a tenth of a second
