## ADDED Requirements

### Requirement: The pictures of the map are unpacked beside the game

The pictures that come with the map SHALL be fetched and turned into numbers outside the page's own thread while the title is shown, and SHALL NOT be sent to the graphics chip. Where that is not possible, the game SHALL unpack them itself.

#### Scenario: The player taps on the title

- **WHEN** the map's pictures were unpacked while the title was shown
- **THEN** the map is built from them without fetching or unpacking anything again

#### Scenario: A browser without the means

- **WHEN** the helper cannot unpack the pictures
- **THEN** the map fetches and unpacks them itself and looks the same
