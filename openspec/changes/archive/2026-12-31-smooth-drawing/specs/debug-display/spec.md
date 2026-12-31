## MODIFIED Requirements

### Requirement: The display names possible problems

The display SHALL say in plain German what may be a problem and, where the game can tell, its cause: a low frame rate, stutters, errors of the program, a missing or slow connection, drawing without the graphics chip and much graphics memory. It SHALL say so when there is none.

#### Scenario: A part of the game is slow

- **WHEN** the frame rate is low because drawing the ground takes most of the time
- **THEN** the display says that the game stutters and names the ground

#### Scenario: Stutters some time ago

- **WHEN** the game stuttered at least five times since the display was opened, but not in the last seconds
- **THEN** the display says how often, where it was worst and why

#### Scenario: The device limits the frame rate

- **WHEN** the game runs at a steady 30 frames per second with little work
- **THEN** the display names a limit of the device, such as the power saving mode

#### Scenario: Everything is fine

- **WHEN** none of these is found
- **THEN** the display says that no problems were found

#### Scenario: Playing without a server

- **WHEN** the game runs without an account, as in the preview
- **THEN** the missing connection is not called a problem

### Requirement: The figures can be looked at and passed on

The display SHALL show on demand the time each part of a frame takes, the streets with stutters since it was opened, the number of things in the scene, the graphics memory, the memory of kept pictures, the graphics, the connection, the last error, the place and the version, and SHALL let the admin copy them as text.

#### Scenario: Find the slow place

- **WHEN** the game stuttered in the Heerener Straße while the display was open
- **THEN** the figures name that street with the longest frame there

#### Scenario: Copying is refused

- **WHEN** the browser does not allow copying
- **THEN** the text is selected for copying by hand
