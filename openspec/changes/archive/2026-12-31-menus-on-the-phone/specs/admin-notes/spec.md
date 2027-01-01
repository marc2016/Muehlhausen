## MODIFIED Requirements

### Requirement: Write a note at a place

The game SHALL let an admin write a note while walking through the village, and SHALL keep with it the position on the map in metres, the street, the direction the player faces, the time and the version of the game.

#### Scenario: Something is missing

- **WHEN** an admin opens "Notiz" on the phone, writes "Hier fehlt eine Bank" and saves
- **THEN** the note is kept with the place where the player stood when the panel was opened

#### Scenario: Typing letters that also steer

- **WHEN** an admin types "was" into the note or touches the panel
- **THEN** the letters appear in the note and the player does not move

#### Scenario: Saving fails

- **WHEN** a note cannot be saved
- **THEN** the game says so and the text stays in the field

#### Scenario: Reload with an unsaved note

- **WHEN** the page is reloaded before a note was saved
- **THEN** the text is in the field again when the panel is opened
