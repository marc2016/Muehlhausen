# Spec Delta

## ADDED Requirements

### Requirement: Players see the loads of others

The game SHALL show what other players have put into open trailers, and the vehicles that they loaded onto the ramp trailer. Only who loaded things SHALL be able to take them out. The server SHALL pass this on and close connections that send more than fits.

#### Scenario: Another player loads a trailer

- **WHEN** another player puts pumpkins into a trailer
- **THEN** the player sees pumpkins in it but does not find them in the panel for loading
