## MODIFIED Requirements

### Requirement: The pictures of the map are unpacked beside the game

The pictures that come with the map SHALL be fetched and turned into numbers outside the page's own thread while the title is shown, and SHALL NOT be sent to the graphics chip. Where that is not possible, the game SHALL unpack them itself. The numbers SHALL be exactly those in the files in every browser, so they SHALL NOT be read from a canvas.

#### Scenario: The player taps on the title

- **WHEN** the map's pictures were unpacked while the title was shown
- **THEN** the map is built from them without fetching or unpacking anything again

#### Scenario: A browser without the means

- **WHEN** the helper cannot unpack the pictures
- **THEN** the map fetches and unpacks them itself and looks the same

#### Scenario: A browser that changes what is read from a canvas

- **WHEN** the browser alters the pixels that a page reads from a canvas
- **THEN** the map opens and is the same as in any other browser
