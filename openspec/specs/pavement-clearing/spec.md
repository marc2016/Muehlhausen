# pavement-clearing Specification

## Purpose

Defines how residents clear and grit the pavement in front of their homes in winter.

## Requirements

### Requirement: Residents clear the pavement

While snow lies in winter, residents SHALL now and then come out of their front door during the day, clear the pavement in front of it with a shovel, grit it, and go in again. All players SHALL see the same residents at the same time.

#### Scenario: Watch a street in winter

- **WHEN** a player waits in a street with pavements on a winter day while snow lies
- **THEN** somebody comes out of a house, and behind their shovel the slabs of the pavement show

#### Scenario: Summer

- **WHEN** it is not winter, or no snow lies
- **THEN** nobody comes out with a shovel

### Requirement: More residents after snowfall

After snowfall more residents SHALL come out than otherwise, and some SHALL have a helper who sweeps.

#### Scenario: Heavy snow

- **WHEN** it has snowed heavily in the last quarter of an hour
- **THEN** about every second home with a pavement has somebody outside in the next quarter of an hour

### Requirement: Cleared pavement snows over

What residents have cleared SHALL turn white again while it snows, and at the latest after 20 minutes.

#### Scenario: Come back later

- **WHEN** half an hour has passed since a resident cleared the pavement
- **THEN** it is white again
