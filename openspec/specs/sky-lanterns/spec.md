# sky-lanterns Specification

## Purpose

Defines the paper lanterns that players light and let rise into the sky.

## Requirements

### Requirement: Lanterns rise into the sky

A lit sky lantern that a player lets go SHALL rise slowly, drift away with the wind, get smaller on its way up, and burn out after four minutes. All players SHALL see it in the same place.

#### Scenario: Let one go

- **WHEN** a player lets a lit lantern go
- **THEN** it leaves the hand, rises above the roofs and drifts to the east

#### Scenario: Come later

- **WHEN** another player joins while the lantern flies
- **THEN** they see it where the first player sees it

### Requirement: Lanterns shine

A lit lantern SHALL shine in the dark, in the hand and in the sky, and SHALL light what is around it.

#### Scenario: Several at night

- **WHEN** a player lets several lanterns go at night
- **THEN** each glows in its own colour with a warm light around it
