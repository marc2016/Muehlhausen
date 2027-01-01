# machine-barn Specification

## Purpose

The barn for tractors and machines on the farm at the Mühlhauser Berg.

## Requirements

### Requirement: The barn has open bays
The barn on the farm at the Mühlhauser Berg SHALL look like a barn with the plan and the roof of the aerial image and SHALL have open bays to the yard. Building it SHALL NOT remove any building or change its number.

#### Scenario: Look at the barn
- **WHEN** the player comes to the yard in front of the barn
- **THEN** they see farm machines in its open bays, and no windows or front door of a house

### Requirement: Farm vehicles stand in the barn
A baler and two tractors SHALL stand in the bays when the game starts, and one bay SHALL be free. The player SHALL be able to walk in, to drive the tractors out and to park vehicles inside. Posts and walls SHALL be in the way.

#### Scenario: Drive out
- **WHEN** the player walks up to a tractor in a bay, gets in and drives towards the yard
- **THEN** the tractor leaves the barn below its beam and can turn in the yard

#### Scenario: Snow
- **WHEN** snow lies in the village
- **THEN** none lies on the vehicles that stand in the barn
