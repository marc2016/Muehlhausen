## ADDED Requirements

### Requirement: Driving through a tunnel

The player SHALL be able to drive through the tunnel with everything that is heavier than a bicycle. Meanwhile they SHALL see its street, its walls, its lamps and the other vehicles in it, while the town above goes dark, and the display SHALL name the tunnel. They SHALL NOT get out there. On foot, on a bicycle and the like they SHALL stay on the square above.

#### Scenario: Drive in

- **WHEN** the player drives a car down the ramp into the tunnel
- **THEN** the tunnel appears around the car, and the town comes back as soon as the car is out at the other end

#### Scenario: Try to get out

- **WHEN** the player brakes in the tunnel and wants to get out
- **THEN** they stay in the car
