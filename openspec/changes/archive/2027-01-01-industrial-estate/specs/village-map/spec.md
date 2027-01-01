## ADDED Requirements

### Requirement: Industrial estate looks like one

The map SHALL show the industrial estate south of the village with its halls, offices, yards and car parks where the aerial images have them. Halls SHALL show gates, docks or offices on their front, and the yards SHALL hold goods and vehicles of trade.

#### Scenario: Walk past the logistics centre

- **WHEN** a player walks along the yard of the logistics centre
- **THEN** lorries and trailers stand at its docks, and pallets and containers stand in the yard

#### Scenario: Visit the estate at night

- **WHEN** it is night
- **THEN** some windows of the offices and the lamps over the gates are lit

#### Scenario: Drive through a car park

- **WHEN** a car follows a lane through a car park of the estate
- **THEN** no parked car stands on the lane

### Requirement: Large buildings stay visible

A building SHALL be shown as long as any part of it is in view, however large it is.

#### Scenario: Stand at the northern end of a hall

- **WHEN** the southern end of a long hall is out of view
- **THEN** its roof is still shown
