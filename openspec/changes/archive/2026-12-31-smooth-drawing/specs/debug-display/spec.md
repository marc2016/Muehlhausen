## MODIFIED Requirements

### Requirement: The figures can be looked at and passed on

The display SHALL show on demand the time each part of a frame takes, the streets with stutters since it was opened, the number of things in the scene, the graphics memory, the memory of kept pictures, the graphics, the connection, the last error, the place and the version, and SHALL let the admin copy them as text.

#### Scenario: Find the slow place

- **WHEN** the game stuttered in the Heerener Straße while the display was open
- **THEN** the figures name that street with the longest frame there

#### Scenario: Copying is refused

- **WHEN** the browser does not allow copying
- **THEN** the text is selected for copying by hand
