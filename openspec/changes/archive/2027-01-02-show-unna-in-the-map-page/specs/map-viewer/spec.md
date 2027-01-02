# Delta for map-viewer

## ADDED Requirements

### Requirement: Known places can be jumped to

The viewer SHALL open at the market of Unna when nobody has looked at the map in this browser before, and otherwise where the owner last looked. It SHALL offer known places of Unna, and Mühlhausen, to jump to.

#### Scenario: Open the map for the first time

- **WHEN** the owner opens the viewer for the first time
- **THEN** the market of Unna is in the middle

#### Scenario: Jump to the station

- **WHEN** the owner chooses "Bahnhof Unna" among the places
- **THEN** the station is in the middle, and the same place can be chosen again

### Requirement: The cross does not stop a gesture

The viewer SHALL move and zoom the map also when a finger starts on the cross, and SHALL NOT magnify the page itself.

#### Scenario: Pinch on the cross

- **WHEN** two fingers open and one of them starts on the cross
- **THEN** the map gets larger, and the buttons keep their size
