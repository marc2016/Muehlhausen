# farm-work Specification

## Purpose

Work on foot at the farm at the Twiete in Uelzen.

## Requirements

### Requirement: Daily work at the farm

At the farm at the Twiete in Uelzen players on foot SHALL be able to fill the hay rack and the trough, bring straw to the barn and feed the hens. Each of these jobs SHALL be paid once a day.

#### Scenario: Water for the cows

- **WHEN** a player fills a bucket at the water tank and empties it at the trough
- **THEN** they get Taler, and the job is done for this day

#### Scenario: Walking away

- **WHEN** a player who carries something leaves the farm or gets into a vehicle
- **THEN** it is put down, and the job can be started again
