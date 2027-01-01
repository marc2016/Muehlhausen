## MODIFIED Requirements

### Requirement: Admins set the time

The game SHALL offer admins a menu to set the season, whether snow lies in winter, the day, the time and how long a day lasts, and to go back to the real time. A change SHALL reach everybody in the village at once and SHALL survive a restart of the server.

#### Scenario: Make it night

- **WHEN** an admin sets the time to 23:00
- **THEN** it gets dark for all players, and the time goes on from there

#### Scenario: Short days

- **WHEN** an admin lets a day last one hour
- **THEN** the time goes on from where it was, 24 times as fast

#### Scenario: Only the season

- **WHEN** an admin sets the season to summer and nothing else
- **THEN** the village looks like summer and still has the real time

#### Scenario: Let snow lie

- **WHEN** an admin chooses "liegt" for the snow on a winter day without snow
- **THEN** the village is white for all players, until an admin chooses otherwise

#### Scenario: Back to the real time

- **WHEN** an admin presses "Echte Zeit"
- **THEN** season, day and time are those of Germany again, and snow comes and goes by itself
