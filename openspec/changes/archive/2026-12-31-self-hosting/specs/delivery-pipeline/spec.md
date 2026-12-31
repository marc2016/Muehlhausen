# Spec Delta

## ADDED Requirements

### Requirement: Published images run on a server
The repository SHALL hold a configuration that runs the published images on a server without the source code, optionally with HTTPS, and SHALL keep saved games and notes when the images are updated.

#### Scenario: Start with a domain
- **WHEN** the owner sets a domain that points to the server and starts the configuration with HTTPS
- **THEN** the game opens at that domain over HTTPS, and players see each other

#### Scenario: Update
- **WHEN** the owner pulls newer images and starts again
- **THEN** the new version runs and all saved games are still there
