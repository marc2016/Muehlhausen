# snow-tracks Specification

## Purpose

Defines the tyre tracks and footprints in the snow, and how they vanish.

## Requirements

### Requirement: Wheels leave tracks in the snow

While snow lies in winter, every vehicle on wheels that moves over snow SHALL leave tyre tracks whoever drives it. The tracks SHALL come out from under its last tyres as they are seen in the picture, in whatever direction it goes, and under the front ones when it goes backwards. This SHALL also go for trailers. Bicycles SHALL leave a single narrow track, and tractors broad ones with lugs. Without snow there SHALL be none.

#### Scenario: Drive over a lawn in winter

- **WHEN** a player drives a car across a snowy lawn
- **THEN** two tyre tracks lead along the way that it came

#### Scenario: Fly

- **WHEN** a helicopter flies over the snow
- **THEN** it leaves no tracks

#### Scenario: Drive to the side

- **WHEN** a car that is seen from the side drives through the snow
- **THEN** its tracks lie close together at the height of its tyres and end at its rear wheels

#### Scenario: Pull a trailer

- **WHEN** a car pulls a trailer through the snow
- **THEN** the tracks of each end at its own tyres

### Requirement: Feet leave prints in the snow

While snow lies in winter, the player, other players, passers-by and the postman SHALL leave footprints when they walk through snow, the left and the right foot in turn.

#### Scenario: Walk through the snow

- **WHEN** the player walks across a snowy lawn
- **THEN** footprints lead from where the player was to where they are

#### Scenario: Jump

- **WHEN** the player jumps while walking
- **THEN** there are no prints below the jump, and both feet where the player lands

### Requirement: Prints need snow

There SHALL be no prints on water, on rails and on streets where the asphalt is bare. When a street is cleared, its prints SHALL be gone, also once snow lies there again.

#### Scenario: A plough comes by

- **WHEN** a plough clears a lane with tyre tracks
- **THEN** the tracks are gone where it cleared the snow

### Requirement: Snow fills the prints

Prints SHALL become paler and vanish: within about three minutes in heavy snow, and within about ten minutes when no snow falls.

#### Scenario: Come back later

- **WHEN** the player comes back to their footprints after ten minutes
- **THEN** the snow is untouched again
