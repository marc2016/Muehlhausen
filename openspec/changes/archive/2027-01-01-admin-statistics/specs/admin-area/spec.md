## ADDED Requirements

### Requirement: Statistics

The admin area SHALL show admins charts for the last 7 days, 30 days or 12 months: players per day, time played per day, time played by weekday and hour, visits by length, time at the wheel by kind of vehicle, and the number of accounts. Each chart SHALL also be there as a list. The server SHALL keep only sums for them, without names, for at most 400 days.

#### Scenario: Look at the statistics

- **WHEN** an admin opens "Statistik" after Anna was in the village for 25 minutes today
- **THEN** today has one player and 25 minutes, and one visit of 15 to 30 minutes is shown

#### Scenario: Vehicles

- **WHEN** a player drives a tractor for ten minutes
- **THEN** tractors have ten minutes more, and nothing says who drove

#### Scenario: Account deleted

- **WHEN** the account of a player is deleted
- **THEN** the sums of the days before stay as they are

#### Scenario: Moderator

- **WHEN** a moderator opens the admin area
- **THEN** the statistics are not offered, and the server refuses them
