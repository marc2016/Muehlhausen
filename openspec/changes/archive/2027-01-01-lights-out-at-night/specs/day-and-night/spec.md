## ADDED Requirements

### Requirement: Lights in the windows follow the time

In the evening the windows of a home SHALL go dark one after another until everybody there is in bed, in each home at its own time. At night only a few windows in the village SHALL be lit, and in the morning the lights SHALL come on again, later on free days. At the turn of the year people SHALL stay up. Other buildings SHALL be lit while somebody is there. The glow in front of a window SHALL go with its light. All players SHALL see the same lights.

#### Scenario: Late in the evening

- **WHEN** a player walks through the village between 21:00 and midnight
- **THEN** one window after another goes dark

#### Scenario: In the middle of the night

- **WHEN** it is 3:00
- **THEN** nearly all homes are dark, and a light is on only here and there

#### Scenario: Early on a weekday in winter

- **WHEN** it is 6:15 on a weekday in January
- **THEN** some homes are lit again and others are still dark

#### Scenario: After closing time

- **WHEN** it is 23:00
- **THEN** the windows of the village shop, the kindergarten and the parish hall are dark

#### Scenario: The last guests have left

- **WHEN** it is 4:00 and nobody sits in the pub
- **THEN** a single light is on there
