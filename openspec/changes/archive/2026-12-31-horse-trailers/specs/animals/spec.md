# Spec Delta

## MODIFIED Requirements

### Requirement: Horses stand on some pastures

Some pastures SHALL have horses instead of cows, and horses SHALL NOT leave the meadow by themselves.

#### Scenario: Meet a horse

- **WHEN** the player comes near a horse
- **THEN** the horse comes to the player as far as it can get

#### Scenario: Pet a horse

- **WHEN** the player stands beside a horse and chooses to pet it
- **THEN** the horse stays, and a heart appears above it

## ADDED Requirements

### Requirement: Player leads horses

The player SHALL be able to take a horse by its rein and lead it anywhere on foot, by key and by button. It SHALL walk behind the player the same way. A horse that is let go on a meadow SHALL graze there from then on. Elsewhere it SHALL go back to its own pasture once nobody sees it. No horse SHALL be in two places at once.

#### Scenario: Lead a horse

- **WHEN** the player stands beside a horse and presses E or the button "Pferd führen"
- **THEN** the horse follows them on a rein, also away from its pasture

#### Scenario: Let go on another meadow

- **WHEN** the player lets go of the horse on another meadow
- **THEN** it grazes there and is missing from its herd

#### Scenario: Let go on a street

- **WHEN** the player lets go of the horse where there is no meadow, or gets into a vehicle there
- **THEN** it waits, and is back on its own pasture once it is out of view
