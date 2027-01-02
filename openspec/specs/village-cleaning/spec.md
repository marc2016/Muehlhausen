# village-cleaning Specification

## Purpose

Defines what makes the village untidy, and how players tidy it.

## Requirements

### Requirement: The village gets untidy
Potholes SHALL come up in the streets, litter and weeds on the pavements, and graffiti on walls without doors and windows, the same ones for all players. The bins of the inner city of Unna SHALL get full. After some hours each SHALL be gone by itself. The graffiti SHALL NOT show names of people or brands.

#### Scenario: Another day
- **WHEN** players look around in the village at the same time
- **THEN** they find the same potholes, litter, weeds, graffiti and full bins

### Requirement: Weeds spread
A place with weeds SHALL begin with few tufts and SHALL get more around them with time. In winter there SHALL be none.

#### Scenario: Wait too long
- **WHEN** nobody weeds a place for some hours
- **THEN** it is larger, and weeding it takes more strokes and pays more

### Requirement: Players tidy up
A player on foot SHALL be able to fill and tamp a pothole, pick up litter piece by piece, pull out weeds, empty a bin and paint over graffiti. When the place is done the player SHALL get Taler, once.

#### Scenario: Mend a pothole
- **WHEN** the player fills it with asphalt twice and tamps it
- **THEN** a flat dark patch is left, and the player gets 5 Taler

### Requirement: Potholes slow vehicles down
A vehicle that the player drives fast through a pothole SHALL lose speed.

#### Scenario: Drive through it
- **WHEN** the player drives over a pothole that nobody has mended
- **THEN** it bumps and the vehicle is slower

### Requirement: Tidying is a task
Each kind SHALL be one task in the to-do list that says how many places there are and leads to the nearest. As there is always something to tidy, the phone SHALL NOT announce it as new.

#### Scenario: Go to the nearest
- **WHEN** the player chooses "Hinführen" at "Schlaglöcher flicken"
- **THEN** the navigation leads to the nearest pothole

### Requirement: Paving stones come loose
On the paving of the inner city of Unna stones SHALL come loose, the same ones for all players, where one can walk to them from a street. A player on foot SHALL be able to set them again and SHALL get Taler for it, once. It SHALL be one task in the to-do list.

#### Scenario: Set the stones
- **WHEN** the player sets three stones and taps them firm
- **THEN** the paving is whole again, and the player gets 4 Taler
