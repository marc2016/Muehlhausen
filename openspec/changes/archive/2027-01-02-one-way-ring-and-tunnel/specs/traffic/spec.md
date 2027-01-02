## ADDED Requirements

### Requirement: Traffic on the ring of Unna

Cars of villagers SHALL drive on the ring of Unna against the clock only, some on the right-hand lane and some on the left-hand one. They SHALL drive through the tunnel, and SHALL NOT stop for anybody on the square above it. The navigation SHALL lead along the ring in its direction only.

#### Scenario: Watch the ring

- **WHEN** the player stands beside the Ostring for a while
- **THEN** all cars on it drive to the north, on both lanes

#### Scenario: Stand above the tunnel

- **WHEN** the player stands on the square above the tunnel and cars drive below
- **THEN** the cars disappear at one end, drive on without stopping, and come out at the other
