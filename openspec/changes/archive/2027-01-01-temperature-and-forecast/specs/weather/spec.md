## ADDED Requirements

### Requirement: The village has a temperature

The game SHALL work out a temperature for the village from the season, the day, the time of day and the weather, the same for all players. It SHALL NOT be above zero while snow lies or falls, and SHALL be above zero while it rains.

#### Scenario: Afternoon in July

- **WHEN** it is three in the afternoon in July and dry
- **THEN** it is warmer than in the early morning of the same day

#### Scenario: Snow in July

- **WHEN** an admin chooses snow in July
- **THEN** the temperature is not above zero

### Requirement: Temperature and weather are shown

The sign at the top left SHALL show a picture of the weather of the village and the temperature, and on large screens also the name of the weather. By night a clear sky SHALL be shown with a moon.

#### Scenario: It begins to snow

- **WHEN** it begins to snow in the village
- **THEN** the picture on the sign changes to snow

### Requirement: The forecast is right

The forecast SHALL show the weather that the village will have, by the clocks of the village, also when its days are shorter than real ones. Weather that an admin chose SHALL go on until its end.

#### Scenario: Wait for the rain

- **WHEN** the forecast says that it rains from about 14:20
- **THEN** it begins to rain when the clocks of the village show 14:20, unless an admin changes the weather
