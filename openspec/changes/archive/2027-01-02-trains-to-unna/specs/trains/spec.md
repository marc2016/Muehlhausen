# trains

## ADDED Requirements

### Requirement: A train connects the villages with Unna

A regional train SHALL run between Mühlhausen and Unna by way of Uelzen, there and back within one period of the timetable. It SHALL turn round at both ends without a jerk, and whoever stays in it SHALL keep their place. The boards SHALL name the end of its line.

#### Scenario: Ride to Unna

- **WHEN** a player gets into the train to Unna at the station Mühlhausen and stays until its second stop
- **THEN** they can get off onto the platform in Unna

#### Scenario: Stay in the train

- **WHEN** a player stays in the train while it stands in Unna
- **THEN** it leaves in the other direction and stops in Uelzen and in Mühlhausen

#### Scenario: Ask in the station hall

- **WHEN** a player enters the station of Unna
- **THEN** the board shows when the next train to Mühlhausen leaves
