## ADDED Requirements

### Requirement: The ring around the old town of Unna

The ring around the old town of Unna SHALL be a one-way street that is driven against the clock. White lines SHALL part its lanes: two, and three where the aerial images show three. Signs SHALL say at its junctions which way to turn and where not to enter.

#### Scenario: Look at the ring

- **WHEN** the player looks at the Ostring north of the Wasserstraße
- **THEN** a broken line parts its two lanes, and the stop line goes across both of them

### Requirement: The tunnel below the town hall

Between the Ringtunnel and the Kantstraße the ring SHALL lead through a tunnel, with a ramp and walls at both ends. The town hall and the old post office SHALL stand above it, on a square for those on foot. Nobody SHALL get from the square onto the ramps, or the other way round, without going around the walls.

#### Scenario: Walk over the tunnel

- **WHEN** the player walks from the fountain in front of the town hall to the north
- **THEN** they cross the tunnel on the square, and no street is in their way

### Requirement: Crossings at traffic lights in Unna

Where traffic lights in the town let people cross, two broken lines SHALL show where to walk. There SHALL be no zebra crossing and no sign for one.

#### Scenario: Look at a junction with lights

- **WHEN** the player looks at the junction of Ostring and Wasserstraße
- **THEN** broken lines lead across the streets, and no signs for zebra crossings stand there

## MODIFIED Requirements

### Requirement: One-way streets have no line in the middle

The map SHALL tell which streets are one-way and in which direction. It SHALL NOT draw a line in the middle of those with a single lane.

#### Scenario: Arms beside the island

- **WHEN** a player stands on the island in the Heerener Straße
- **THEN** neither of the two arms beside it has a broken line in the middle
