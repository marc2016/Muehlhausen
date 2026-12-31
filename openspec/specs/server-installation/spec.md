# server-installation Specification

## Purpose

Defines how the game is set up, updated, backed up and restored on a server with the scripts in `deploy/`.

## Requirements

### Requirement: Setup asks and starts the game

The setup script SHALL ask where to install, for the version, the port and the database password, SHALL put `compose.yaml`, `.env`, `update.sh`, `backup.sh` and `restore.sh` into the installation folder and SHALL offer to start the game from the published images.

#### Scenario: First setup

- **WHEN** the owner runs `install.sh` and accepts every default
- **THEN** the frontend, the backend and the database run from the subfolder `muehlhausen`

### Requirement: Secrets are made on the server

The setup script SHALL generate the database password, unless one is entered, and the admin code, SHALL store them in `.env` readable by its owner only, and SHALL not show them. The repository SHALL hold neither.

#### Scenario: Generated secrets

- **WHEN** the owner leaves the password empty
- **THEN** `.env` holds a random password and a random admin code, and the terminal showed neither

### Requirement: Setup can be run again

Run in an existing installation, the setup script SHALL keep the database, the secrets and every setting it does not ask for, and SHALL keep a replaced `compose.yaml` as `compose.yaml.previous`.

#### Scenario: Second run

- **WHEN** the owner runs `install.sh` again and accepts every default
- **THEN** `.env` and the data are unchanged

### Requirement: Update keeps settings and data

The update script SHALL bring `compose.yaml`, the scripts and the images up to date, SHALL ask before it changes `.env`, and SHALL leave the running containers alone when the images cannot be pulled. In a terminal it SHALL offer a menu, which also switches automatic updates on and off; an automatic update SHALL make a backup before it restarts containers.

#### Scenario: Update

- **WHEN** the owner runs `update.sh` and presses Enter
- **THEN** the newest build of the version in `.env` runs and all saved games are still there

#### Scenario: Images not available

- **WHEN** the images cannot be pulled
- **THEN** the containers keep running unchanged

### Requirement: Backup and restore

The backup script SHALL write the database, `.env` and `compose.yaml` into one archive that only its owner can read, while the game runs. The restore script SHALL ask before it replaces the database with that of an archive and SHALL not change `.env`.

#### Scenario: Move to another server

- **WHEN** the owner installs the game on a new server and restores an archive there
- **THEN** the saved games and notes of the archive are there

#### Scenario: Database not running

- **WHEN** the backup script cannot dump the database
- **THEN** it says so, leaves no archive behind and exits with an error

### Requirement: Settings for mail

The installation SHALL take the address of the game and the access to a mail server from `.env`, all optional, and the update script SHALL offer to set them up.

#### Scenario: Update of an installation without mail

- **WHEN** the owner runs `update.sh` after this change and does not want mail
- **THEN** the settings are added as comments and the game runs as before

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
