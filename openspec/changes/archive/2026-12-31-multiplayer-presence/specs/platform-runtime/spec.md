# Spec Delta

## ADDED Requirements

### Requirement: WebSocket through the frontend

The frontend container SHALL forward WebSocket connections at `/api/play` to the backend.

#### Scenario: Connect through the frontend

- **WHEN** a browser opens a WebSocket connection to `/api/play` at the address of the frontend
- **THEN** the backend accepts it and greets the player
