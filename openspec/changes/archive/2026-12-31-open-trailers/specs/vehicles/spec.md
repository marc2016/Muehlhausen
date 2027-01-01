# Spec Delta

## ADDED Requirements

### Requirement: Usual cars pull open trailers

Cars SHALL be able to pull open trailers, hitched and unhitched as with a tractor, except sports cars and convertibles. Only off-roaders, pickups and tractors SHALL pull horse trailers, and only tractors farm trailers. Three open trailers SHALL stand near the start: a small one, a large flat one, and a low one with a ramp.

#### Scenario: Hitch an open trailer

- **WHEN** the player backs an estate car up to an open trailer and presses F or the button
- **THEN** the trailer follows the car

#### Scenario: Too heavy for a small car

- **WHEN** a small car stands in front of a horse trailer or a tipper
- **THEN** hitching is not offered

### Requirement: Open trailers take things from the bag

The player SHALL be able to put firewood, food, pumpkins and presents from the bag into the small and the large open trailer and to take them out again, on foot beside a trailer that nobody pulls at the moment. The small one SHALL take 30 pieces and the large one 60. What is loaded SHALL be seen in the trailer.

#### Scenario: Load firewood

- **WHEN** the player stands beside the trailer, presses E or the button "Beladen" and taps on the firewood in the bag
- **THEN** wood goes from the bag into the trailer and is seen there, also on the drive

#### Scenario: Trailer is full

- **WHEN** the trailer has no room left
- **THEN** nothing more leaves the bag, and the panel says so

#### Scenario: Bag is full

- **WHEN** the player unloads more firewood than the bag has room for
- **THEN** the rest stays in the trailer

### Requirement: Ramp trailer takes small vehicles

The player SHALL be able to load a go-kart, or up to two bicycles or skateboards, that stand behind the ramp trailer, and to let them down again. The ramp SHALL come down while it is needed. Vehicles on the trailer SHALL move with it and SHALL NOT be ridden meanwhile.

#### Scenario: Take a bicycle along

- **WHEN** a bicycle stands behind the trailer and the player presses E or the button "Aufladen" there
- **THEN** it goes up the ramp and comes along when the trailer is pulled

#### Scenario: Unload

- **WHEN** the player chooses "Abladen" behind the trailer and there is room
- **THEN** the vehicle rolls down and can be ridden

#### Scenario: No room

- **WHEN** a go-kart or two bicycles are on the trailer
- **THEN** loading another vehicle is not offered
