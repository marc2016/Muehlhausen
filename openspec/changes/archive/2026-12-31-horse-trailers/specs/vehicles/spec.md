# Spec Delta

## ADDED Requirements

### Requirement: Horse trailers carry horses

The game SHALL have three horse trailers beside the pasture with horses near the start: a closed one and an open one of wood for two horses each, and a large one for four. The player SHALL be able to load a horse that they lead at the back of a trailer nobody pulls at the moment, and to let the horses out there again. The ramp SHALL come down while it is needed. Horses in a trailer SHALL be seen in it where its walls do not hide them, and a vehicle that pulls horses SHALL be slower than without them.

#### Scenario: Load a horse

- **WHEN** the player leads a horse to the back of a trailer with room and presses E or the button "Einladen"
- **THEN** the horse walks up the ramp and stands in the trailer

#### Scenario: Trailer is full

- **WHEN** the player leads a horse to a trailer without room
- **THEN** loading is not offered

#### Scenario: Let a horse out

- **WHEN** the player stands behind a trailer with horses and presses E or the button "Ausladen"
- **THEN** one horse comes out; on a meadow it begins to graze there, elsewhere the player leads it

### Requirement: Cars pull small horse trailers

Off-roaders and pickups SHALL be able to pull the two small horse trailers, hitched and unhitched as with a tractor. They SHALL NOT pull the large one or farm machinery. Tractors SHALL pull all of them.

#### Scenario: Hitch a trailer to a pickup

- **WHEN** the player backs a pickup up to a small horse trailer and presses F or the button
- **THEN** the trailer follows the pickup

#### Scenario: Too heavy

- **WHEN** a pickup stands in front of the large horse trailer or a tipper
- **THEN** hitching is not offered
