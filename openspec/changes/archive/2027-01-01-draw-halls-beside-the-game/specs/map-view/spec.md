## ADDED Requirements

### Requirement: Large pictures do not stop the game

The picture of a building with more than 200 m² of ground SHALL be drawn beside the game where the browser allows it, and be asked for before the building comes into view. Whatever is drawn for the wide view beside the game SHALL only use drawing commands that work there.

#### Scenario: Walking towards a hall

- **WHEN** the player walks through the industrial area
- **THEN** no frame waits for the picture of a hall, which appears once it is drawn

#### Scenario: No helper

- **WHEN** the browser starts no helper
- **THEN** the map draws the hall itself when it comes into view

#### Scenario: A fallen tree in the wide view

- **WHEN** a closed way with a fallen tree comes into the wide view
- **THEN** the helpers go on drawing the ground
