# Spec Delta

## ADDED Requirements

### Requirement: Players see the horses of others

The game SHALL show the horse that another player leads, and the horses in a trailer that another player loaded, unloaded or pulls. The server SHALL pass this on and close connections that send more horses than fit into a trailer.

#### Scenario: Another player loads a horse

- **WHEN** another player leads a horse into a trailer and drives away with it
- **THEN** the player sees the horse walk behind them and then stand in the trailer, and it is missing from the pasture
