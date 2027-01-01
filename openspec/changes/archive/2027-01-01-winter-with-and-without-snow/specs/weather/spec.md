## MODIFIED Requirements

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
