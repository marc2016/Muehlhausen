## MODIFIED Requirements

### Requirement: Some street lamps carry posters

Single street lamps SHALL carry a small advertising poster, the same lamps for all players. The posters SHALL advertise what there is in the game, SHALL suit the season and SHALL NOT show real brands. They SHALL NOT hang over a street, and the same poster SHALL NOT hang twice close together. Every ten minutes another poster SHALL hang on each of these lamps, but a poster SHALL NOT change while the player can see its lamp.

#### Scenario: Walk along a street

- **WHEN** a player walks through the village
- **THEN** a poster hangs on a street lamp now and then, while most lamps have none

#### Scenario: Winter

- **WHEN** it is winter in the village
- **THEN** posters advertise sledging and cocoa, and none advertises boats or bathing

#### Scenario: Christmas

- **WHEN** the street lamps wear their Christmas stars
- **THEN** star and poster can both be seen

#### Scenario: Come back later

- **WHEN** a player comes back to a lamp after a quarter of an hour
- **THEN** another poster hangs there

#### Scenario: Stay at a lamp

- **WHEN** a player stands at a lamp with a poster for a quarter of an hour
- **THEN** the poster stays until the lamp is out of view

## ADDED Requirements

### Requirement: Posters can be read from close by

Whoever stands on foot at a street lamp with a poster SHALL be able to look at the poster large, with a picture, a text and the place it is about. It SHALL fit on every screen, and a button, a touch beside it or any key SHALL close it.

#### Scenario: Look at a poster

- **WHEN** a player stands at a lamp with a poster and chooses "Ansehen"
- **THEN** the same poster fills the screen as far as it fits

#### Scenario: Walk on

- **WHEN** the player presses a key to walk while a poster is shown
- **THEN** the poster closes
