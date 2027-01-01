# Spec Delta

## MODIFIED Requirements

### Requirement: Server keeps saved games safely

The server SHALL store saved games in a PostgreSQL database so that they survive a restart, SHALL NOT store or log the codes, and SHALL limit the size and number of saved games.

#### Scenario: Server restarts

- **WHEN** the server and its database are restarted with the same volume
- **THEN** all saved games are still there

#### Scenario: Too large

- **WHEN** a client sends a saved game above the limit, something that is not a JSON object or a malformed code
- **THEN** the server refuses it and stores nothing
