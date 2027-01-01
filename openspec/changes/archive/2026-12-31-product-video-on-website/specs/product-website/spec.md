## ADDED Requirements

### Requirement: Product video

The website SHALL offer a video that shows the game with music and a German speaker. It SHALL load the video only when the visitor plays it, and SHALL say that music and voice were made with AI.

#### Scenario: Open the page

- **WHEN** the page loads
- **THEN** a picture stands in the place of the video, and the video itself is not loaded

#### Scenario: Play the video

- **WHEN** the visitor presses play
- **THEN** the video plays on the page, with sound and controls
