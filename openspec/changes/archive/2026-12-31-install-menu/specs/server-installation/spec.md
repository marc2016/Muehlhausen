## ADDED Requirements

### Requirement: Setup script opens with a menu

In a terminal the setup script SHALL show a menu to install, to install with the data of a backup and to manage each installation found in a subfolder. In a folder that holds an installation it SHALL open the menu of that installation. With `--setup`, or without a terminal, it SHALL run the setup without a menu.

#### Scenario: New server

- **WHEN** the owner runs `install.sh` in a terminal in an empty folder and presses Enter
- **THEN** the questions of the setup follow

#### Scenario: Installation in a subfolder

- **WHEN** the owner runs `install.sh` again next to the subfolder `muehlhausen` and presses Enter
- **THEN** the menu of that installation appears, with update, version, backup, restore, status, logs, automatic updates, settings, start and stop

#### Scenario: Move with a backup

- **WHEN** the owner chooses to install with a backup and names an archive made by `backup.sh`
- **THEN** the game is installed and runs with the data of the archive

#### Scenario: Not a backup

- **WHEN** the named file is not such an archive
- **THEN** the script says so and nothing is installed

### Requirement: Settings can be changed from the menu

The menu of an installation SHALL list the settings with their values, without showing secrets, and SHALL change `.env` only after a yes, keeping the one before as `.env.previous`. It SHALL not offer the database password.

#### Scenario: Change the port

- **WHEN** the owner chooses the port, types another one and confirms
- **THEN** the game answers on the new port and all other settings are unchanged

#### Scenario: Value that cannot work

- **WHEN** the owner types a port that is not a number from 1 to 65535
- **THEN** the script says so and asks again

### Requirement: The game can be stopped and started from the menu

The menu of an installation SHALL start or restart the game, and SHALL stop it after asking. Stopping SHALL keep the data.

#### Scenario: Stop

- **WHEN** the owner chooses to stop the game and confirms
- **THEN** the containers stop and the saved games are kept
