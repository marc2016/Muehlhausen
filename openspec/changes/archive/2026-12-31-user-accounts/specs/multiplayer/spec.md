# Spec Delta

## ADDED Requirements

### Requirement: Only players with an account get in

The server SHALL accept a connection to the shared map only from whoever is signed in, and SHALL close it when the account is blocked, deleted or gets a new password from an admin.

#### Scenario: Not signed in

- **WHEN** a connection is opened without a valid session
- **THEN** the server refuses it with 401

#### Scenario: Sent away

- **WHEN** an account is blocked while its player is on the map
- **THEN** the player is back at the title, and the others no longer see them
