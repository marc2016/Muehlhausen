## ADDED Requirements

### Requirement: Plans hold journeys by train
The plans of some commuters SHALL take them to work and back by train, and some villagers SHALL go to the town for a few hours now and then, but not on Sundays and holidays. They SHALL walk to the nearest station if one is near their home, and SHALL NOT be at home until they are back.

#### Scenario: Go to work by train
- **WHEN** the player follows a commuter who takes the train from their door in the morning
- **THEN** they walk to the platform, get into the next train, and are not at home for the day

#### Scenario: Come home
- **WHEN** the player stands at a station late in the afternoon
- **THEN** villagers get out of the trains and walk home
