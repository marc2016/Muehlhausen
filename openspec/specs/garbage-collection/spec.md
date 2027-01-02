# garbage-collection Specification

## Purpose

Defines the garbage trucks, the bins they empty and the residents who put these out.

## Requirements

### Requirement: A garbage truck empties the bins

From 6 to 20 o'clock of the village's time, garbage trucks SHALL drive through the streets of the villages every day, so that each bin is emptied about once an hour. At each bin the truck SHALL stop, and the loader SHALL get off the step, fetch the bin, have it emptied by the lift and put it back. All players SHALL see the trucks at the same places.

#### Scenario: Watch the truck

- **WHEN** a truck comes to a bin at the street
- **THEN** it stops, the loader brings the bin to the lift, which turns it over, and puts it back before the truck drives on

#### Scenario: Stand in the way

- **WHEN** a player stands in front of the truck
- **THEN** it waits and asks to be let through

#### Scenario: At night

- **WHEN** it is later than 20 o'clock
- **THEN** no truck drives and no bin stands at the street

### Requirement: Residents put out their bins

Houses of the villages SHALL have one bin that is collected. It SHALL stand at the kerb some minutes before the truck comes and at the house again some minutes after it. A resident SHALL be seen pulling it if a player is near and there is a way on foot.

#### Scenario: Before the truck comes

- **WHEN** the truck is due in a few minutes and a player stands near the house
- **THEN** a resident pulls the bin to the street and goes back home

#### Scenario: After the truck has gone

- **WHEN** the bin is empty and some minutes have passed
- **THEN** a resident takes it back to its place at the house

### Requirement: Drive the garbage truck

Players SHALL be able to borrow a garbage truck like other vehicles on a timetable, and SHALL find the trucks on the map.

#### Scenario: Get into the truck

- **WHEN** a player gets into a garbage truck
- **THEN** they drive it, and the collection goes on with it after it was given back
