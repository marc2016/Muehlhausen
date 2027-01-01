## ADDED Requirements

### Requirement: The plan at a stop can be read
Whoever stands on foot at the sign of a bus stop SHALL be able to look at its plan. It SHALL name the stop and tell about when the next buses come there, with the line and where each goes, the soonest first, and SHALL follow the buses while it is open. For each line that stops there it SHALL show the way with the place of the stop, and the stops that follow with about how many minutes it takes to get there. It SHALL only tell of buses that stop at this sign, not of those on the other side of the street.

#### Scenario: Look for the next bus
- **WHEN** the player stands at a bus stop and presses "Fahrplan"
- **THEN** the plan opens and says at the top which bus comes next, where it goes and in about how many minutes

#### Scenario: The bus arrives
- **WHEN** a bus opens its doors at the stop while the plan is open
- **THEN** the plan says that it stands there now

#### Scenario: Walk on
- **WHEN** the player closes the plan
- **THEN** they can walk on at once
