# weather Specification

## Purpose

Defines rain, thunderstorms and puddles in the village, and how admins set the weather.

## Requirements

### Requirement: Rain and thunderstorms

Outside of winter there SHALL be clouds, drizzle, rain and thunderstorms in the village now and then, with pauses in between, beginning and ending softly. In winter there SHALL be the same except for thunderstorms while no snow lies. All players SHALL see the same weather at the same time.

#### Scenario: Play for a while in July

- **WHEN** a player plays for several hours in July
- **THEN** it begins to rain and stops again

#### Scenario: Thunderstorm

- **WHEN** there is a thunderstorm
- **THEN** it is dark, lightning strikes, thunder follows it, and lamps shine

#### Scenario: Short days

- **WHEN** a day in the village lasts only an hour
- **THEN** a shower still lasts for minutes

### Requirement: Puddles

When it rains, puddles SHALL form on streets and paths and stay for a while after the rain. Water SHALL spray when the player walks or jumps into one.

#### Scenario: Jump into a puddle

- **WHEN** the player lands in a puddle after a jump
- **THEN** water sprays up and a splash is heard

### Requirement: Weather is heard

Rain and thunder SHALL be heard outside, unless the player has turned the sound off.

#### Scenario: Go inside

- **WHEN** the player goes into a house while it rains
- **THEN** the rain is no longer heard

### Requirement: Admins set the weather

The admin menu SHALL let admins choose sun, clouds, drizzle, rain, thunderstorm or snow, for a time or until they change it, and let the weather change by itself again. A choice SHALL reach everybody in the village at once and SHALL survive a restart of the server. Without a server it SHALL hold for the open page only. Where an admin lets it snow in winter, snow SHALL lie as long as the choice lasts.

#### Scenario: Choose a thunderstorm

- **WHEN** an admin presses "Gewitter"
- **THEN** a thunderstorm comes up for all players within seconds

#### Scenario: Only for a while

- **WHEN** an admin chooses rain for ten minutes
- **THEN** after ten minutes the weather changes by itself again

#### Scenario: Somebody else tries

- **WHEN** a player who is no admin sends a request to set the weather
- **THEN** the server answers 403 and the weather stays as it was

### Requirement: Rain and light cost little
The work of drawing rain SHALL NOT grow with how hard it rains. The light at night SHALL be put together without sending a new picture to the graphics chip in every frame, and SHALL NOT be drawn again while nothing in it changes.

#### Scenario: A thunderstorm at night
- **WHEN** the player stands in the village in a thunderstorm at night
- **THEN** the rain looks as in lighter rain, only denser, longer and more slanted
- **AND** the game does no more work for it than in drizzle

### Requirement: The village has a temperature

The game SHALL work out a temperature for the village from the season, the day, the time of day and the weather, the same for all players. It SHALL NOT be above zero while snow lies or falls, and SHALL be above zero while it rains.

#### Scenario: Afternoon in July

- **WHEN** it is three in the afternoon in July and dry
- **THEN** it is warmer than in the early morning of the same day

#### Scenario: Winter without snow

- **WHEN** it is winter and the snow melts or is gone
- **THEN** the temperature is a little above zero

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

### Requirement: Clouds throw shadows in summer

In summer the shadows of clouds SHALL drift over the village with the wind, over the ground as well as over houses, people and vehicles. While the sun shines there SHALL be a few large ones with soft edges, and with clouds many with patches of sun between them. They SHALL be at the same place for all players and stay there on the map when a player walks on. There SHALL be none at night, in rain and in other seasons.

#### Scenario: A sunny day in summer

- **WHEN** a player stands on a meadow on a sunny summer day
- **THEN** now and then a large soft shadow drifts over it to the east

#### Scenario: Clouds come up

- **WHEN** the weather changes from sun to clouds
- **THEN** the few shadows fade into many, and between them are patches of sun

#### Scenario: Rain and night

- **WHEN** it rains, or the sun has set
- **THEN** there are no shadows of clouds
