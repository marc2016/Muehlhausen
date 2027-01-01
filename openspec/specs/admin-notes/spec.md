# admin-notes Specification

## Purpose

Defines how admins leave notes at a place in the village, who may do it, where the notes are kept and how Claude reads them.

## Requirements

### Requirement: Write a note at a place
The game SHALL let an admin write a note while walking through the village, and SHALL keep with it a picture of what the game showed, the position on the map in metres, the street, the time and the version of the game. The position SHALL be the spot that the admin tapped in the picture, which a ring SHALL mark there. Without a tap it SHALL be where the player stands, with the direction the player faces, or the middle of the view while the admin looks around or through binoculars. Every note SHALL get a picture and a position of its own, also when several are written one after the other.

#### Scenario: Something is missing
- **WHEN** an admin opens "Notiz" on the phone, writes "Hier fehlt eine Bank" and saves
- **THEN** the note is kept with the place where the player stood when the panel was opened, and with a picture of it

#### Scenario: Something away from the player
- **WHEN** an admin taps on a cabinet in the picture and saves the note
- **THEN** the note has the place of the cabinet, and a ring marks it in the kept picture

#### Scenario: Second note in the same panel
- **WHEN** an admin has saved a note and writes another one without closing the panel
- **THEN** the second note has a new picture, and not the spot that was tapped for the first

#### Scenario: No picture
- **WHEN** the game cannot take a picture or the device has no room for it
- **THEN** the note is kept without one

#### Scenario: Typing letters that also steer
- **WHEN** an admin types "was" into the note or touches the panel
- **THEN** the letters appear in the note and the player does not move

#### Scenario: Saving fails
- **WHEN** a note cannot be saved
- **THEN** the game says so and the text stays in the field

#### Scenario: Reload with an unsaved note
- **WHEN** the page is reloaded before a note was saved
- **THEN** the text is in the field again when the panel is opened

### Requirement: See, copy and delete notes
The game SHALL list the open notes, and SHALL show their pictures, SHALL let an admin delete a note and copy all notes with their places as text, and SHALL hand on all pictures, each with the text of its note below it.

#### Scenario: Copy all notes
- **WHEN** an admin presses "Alle kopieren"
- **THEN** the clipboard holds every note with street, position and time, or the text is shown for copying by hand if the browser refuses

#### Scenario: Share with pictures
- **WHEN** an admin presses "Mit Bildern teilen" on a phone
- **THEN** the phone offers its apps to take the pictures and the text

#### Scenario: Sharing is not possible
- **WHEN** the browser cannot share files
- **THEN** the button says "Bilder speichern" and saves the pictures as files

#### Scenario: Delete a note
- **WHEN** an admin presses "Löschen" at a note and confirms
- **THEN** the note is gone from the list

### Requirement: Only admins
The game SHALL offer notes only to admins, and the server SHALL refuse to list, save or delete notes for whoever is neither signed in as an admin nor sends the admin code.

#### Scenario: Ordinary player
- **WHEN** a player or a moderator opens the game from the server
- **THEN** there is no button for notes

#### Scenario: Admin
- **WHEN** an admin is signed in
- **THEN** notes can be written without another code

#### Scenario: Script with the code
- **WHEN** a request for notes carries the admin code instead of a session
- **THEN** the server answers it

#### Scenario: Neither role nor code
- **WHEN** a request for notes comes from no admin and carries no code or a wrong one, or the server has no code
- **THEN** the server answers 403

#### Scenario: Many wrong codes
- **WHEN** 100 requests within 15 minutes carried a wrong code
- **THEN** the server accepts no code for up to 15 minutes, and admins who are signed in notice nothing

### Requirement: Notes in the preview without a server
In the published preview the game SHALL keep notes in the database of the artifact, and SHALL keep them on the device when that database is not available.

#### Scenario: Preview with its database
- **WHEN** the owner saves a note in the preview
- **THEN** Claude can read it without the owner sending it

#### Scenario: Preview without its database
- **WHEN** the database does not answer
- **THEN** the note is kept on the device and the panel asks to copy the notes into the chat

### Requirement: Notes survive a restart
The server SHALL keep notes in the same database as the saved games.

#### Scenario: Restart
- **WHEN** the server restarts with the same database
- **THEN** all notes are still there
