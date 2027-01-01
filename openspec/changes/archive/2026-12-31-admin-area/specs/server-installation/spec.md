## ADDED Requirements

### Requirement: Settings for mail

The installation SHALL take the address of the game and the access to a mail server from `.env`, all optional, and the update script SHALL offer to set them up.

#### Scenario: Update of an installation without mail

- **WHEN** the owner runs `update.sh` after this change and does not want mail
- **THEN** the settings are added as comments and the game runs as before
