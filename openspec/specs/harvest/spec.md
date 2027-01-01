# harvest Specification

## Purpose

Defines how the harvest gets from the fields over trailers to the farms, and what players get for it.

## Requirements

### Requirement: Harvesters collect the crop
Harvesters SHALL collect what they reap from a ripe crop, loader wagons the grass they pick up, and flat trailers the bales they pass. A bar above the vehicle SHALL show how full it is. Where no ripe crop stands, nothing SHALL be collected.

#### Scenario: The tank is full
- **WHEN** the tank of a harvester is full
- **THEN** the player is told to drive to a trailer, and can go on reaping without collecting more

### Requirement: Harvesters fill trailers
A harvester SHALL hand over its load by itself to a tipper beside it that is empty or holds the same crop, whoever pulls the tipper. The load SHALL be seen in the trailer by all players.

#### Scenario: Two players reap together
- **WHEN** a player drives a tipper beside the combine harvester of another one
- **THEN** the grain flows into the tipper while both drive

### Requirement: Farms take the harvest
Loaded trailers SHALL be unloaded at any farm of the village. Whoever drives SHALL get one Taler for each tenth of a load, and whoever fills a tipper as well. When a trailer is full, the player SHALL be led to the nearest farm unless they have another goal.

#### Scenario: Deliver grain
- **WHEN** a player stops with a full trailer at a farm and chooses "Abladen"
- **THEN** the trailer is empty and the player gets 10 Taler
