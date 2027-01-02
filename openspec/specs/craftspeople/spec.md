# craftspeople Specification

## Purpose
Who repairs and maintains things in the village, when and where, and what is seen of it.

## Requirements

### Requirement: Craftspeople come with their vans
In working hours, orange vans SHALL drive through the village by timetable and stop where there is work. Whoever gets out SHALL ring, say something and do the work, dressed and equipped for their trade: roofer, chimney sweep, painter, joiner, gardener, electrician and plumber. All players SHALL see them at the same place unless someone holds them up.

#### Scenario: Working hours
- **WHEN** it is a working day between 7 and 17 o'clock, or Saturday before 13 o'clock
- **THEN** all vans are on their way

#### Scenario: Holiday
- **WHEN** it is a Sunday or a holiday
- **THEN** of the craftspeople only the emergency service for street lamps and pipes comes, from 6 to 22 o'clock

#### Scenario: Borrow the van
- **WHEN** a player asks for the van
- **THEN** it is lent as the other vehicles that drive by timetable are

### Requirement: Work on the house
The work at a house SHALL be seen while it goes on. The roofer SHALL replace tiles and the chimney sweep SHALL sweep on the roof, with a ladder at the house; the joiner SHALL saw in front of the door; the painter SHALL give the front a new colour.

#### Scenario: A house is painted
- **WHEN** the painter works at a house
- **THEN** the new colour grows over the front, and the house keeps it after the painter has left until it is painted again

### Requirement: Work in the garden
The gardener SHALL trim bushes and mow lawns, and rake in autumn and winter instead of mowing.

#### Scenario: Autumn
- **WHEN** the gardener works on a lawn in autumn
- **THEN** a heap of leaves grows next to it

### Requirement: Repairs on the street
Some street lamps SHALL flicker in the dark until the electrician has repaired them. Now and then a pipe SHALL burst under the street, until the plumber has mended it. Cars SHALL drive around the hole.

#### Scenario: Burst pipe
- **WHEN** a pipe has burst
- **THEN** water gushes out and a puddle grows, the plumber comes some minutes later, and the street dries after the repair

### Requirement: The chimney sweep brings luck
A player near a chimney sweep SHALL be able to greet them. For the rest of the day fish SHALL then bite sooner and no boot SHALL be on the hook.

#### Scenario: Greet
- **WHEN** a player greets a chimney sweep on a roof
- **THEN** the sweep answers, the player is told about the luck, and the button is gone until the next day

### Requirement: The city cleaning keeps the pavements clean
An orange truck of the city cleaning SHALL drive through the villages by timetable, every day from 6 to 20 o'clock. Whoever gets out SHALL wear orange with a cap, pick up litter with tongs and scrape weeds from the joints. In winter, when nothing grows, they SHALL pick up litter only.

#### Scenario: Somebody cleans the pavement
- **WHEN** a player meets the truck of the city cleaning where it has stopped
- **THEN** somebody removes the litter or weeds there piece by piece until nothing is left
