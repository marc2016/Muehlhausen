# riding-along

## MODIFIED Requirements

### Requirement: A bus takes the player to a stop

In a bus the player SHALL choose between a stop of its line and riding along without a goal. The choice SHALL name the line and where the bus goes. At the chosen stop they SHALL get out by themselves, and the bus SHALL go on. Otherwise they SHALL get out at the next stop after they have asked for it.

#### Scenario: At the chosen stop

- **WHEN** the bus opens its doors at the stop that the player has chosen
- **THEN** the player stands beside the bus, and the bus drives on
