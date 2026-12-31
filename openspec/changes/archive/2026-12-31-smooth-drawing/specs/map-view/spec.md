## ADDED Requirements

### Requirement: New ground does not stop the game

The game SHALL draw the ground in the background and ahead of the player, so that no frame waits for it. Where the browser offers no background work, it SHALL draw at most one piece per frame.

#### Scenario: Walk, sprint and drive

- **WHEN** the player moves through parts of the village that were not in view before
- **THEN** no frame takes longer than 34 ms because of the ground

#### Scenario: Jump to another place

- **WHEN** an admin teleports
- **THEN** the view appears when the ground is there, after two seconds at the latest

### Requirement: Pictures take a limited amount of memory

The game SHALL reuse the textures of figures and SHALL drop pictures that were not seen for longest. The pictures of vehicles SHALL NOT take more than 16 MB beyond those in view.

#### Scenario: Stand still

- **WHEN** the player stands for ten seconds while animals and passers-by walk around
- **THEN** their steps do not make new textures again and again, at any step of the zoom

#### Scenario: Many vehicles turn

- **WHEN** ten vehicles are seen from all directions one after another
- **THEN** their pictures take at most 16 MB

## MODIFIED Requirements

### Requirement: Wide views do not stop the game

The game SHALL keep reacting while a wide view is drawn, and SHALL never show empty space inside the map. In the furthest view, houses, trees and fences SHALL be part of large pictures, so that fewer than 500 objects are in the scene.

#### Scenario: Zoom out for the first time

- **WHEN** pieces of the view are not drawn yet
- **THEN** a simpler picture of the map is visible there and the player can go on moving

#### Scenario: Look over the village

- **WHEN** the player zooms out as far as possible on a computer
- **THEN** the view is complete after about three seconds
- **AND** cars and people still pass behind houses and trees
