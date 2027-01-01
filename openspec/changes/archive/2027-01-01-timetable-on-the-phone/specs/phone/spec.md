## ADDED Requirements

### Requirement: An app shows the timetables

The phone SHALL have an app "Fahrplan" that shows the lines on which players can ride along as a simple diagram, with every stop and the trains or buses on their way. Lines, stops and times SHALL follow from the timetable and the map. For each station it SHALL tell the next trains, where they go and when they leave; for each bus line, in the direction that the player chooses, it SHALL list the stops in order and about when the next bus is there. A button beside each stop SHALL lead the player there.

#### Scenario: Next train

- **WHEN** a player opens the app
- **THEN** the nearest station comes first, with its next train at the top and the time until it leaves

#### Scenario: A bus that is stuck in traffic

- **WHEN** a player looks at the stops of a bus
- **THEN** the times are given in whole minutes and called an estimate

#### Scenario: To the stop

- **WHEN** a player taps the button beside "Uelzen"
- **THEN** the phone is put away and the navigation leads to the station Uelzen

#### Scenario: The lines change

- **WHEN** a train stops at one more station of the map
- **THEN** the app shows that station without a change of its own
