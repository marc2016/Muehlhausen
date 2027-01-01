# platform-runtime Specification

## Purpose

Defines how the frontend and the backend of Mühlhausen start, are configured, reach each other and report their health and version.

## Requirements

### Requirement: Game starts in the browser
The frontend SHALL deliver the game as a web page that opens with a title scene showing the name "Mühlhausen" as the logo of the game, and the version of the game. When the picture of the logo cannot be loaded, the title scene SHALL show the name as text.

#### Scenario: Open the game
- **WHEN** a player opens the address of the frontend in a current browser
- **THEN** the title scene appears with the wooden sign "Unna Mühlhausen" and the version

#### Scenario: Logo cannot be loaded
- **WHEN** the picture of the logo is missing
- **THEN** the title scene shows the name "Mühlhausen" as text and the game can be started

### Requirement: Title scene shows a living village
Behind the logo, the title scene SHALL show a skyline of houses with hills and drifting clouds, and people and animals that move. It SHALL fit the season and the time of day in the village. The logo and all texts SHALL stay readable on phones and on large screens.

#### Scenario: Summer day
- **WHEN** a player opens the game on a summer day
- **THEN** people walk along the houses, animals are on the meadow, and butterflies and bees fly

#### Scenario: Winter night
- **WHEN** a player opens the game on a winter night
- **THEN** snow lies on the roofs, windows are lit, stars are in the sky, and no insects fly

#### Scenario: Phone turned
- **WHEN** the player turns the phone or changes the size of the window
- **THEN** the skyline fills the new width, and the logo and all texts can be read

### Requirement: Pixel art stays sharp
The game SHALL scale its picture to the browser window without smoothing the pixels and without distorting its proportions.

#### Scenario: Resize the window
- **WHEN** the player changes the size of the browser window
- **THEN** the picture is scaled to fit, keeps its proportions and shows hard pixel edges

### Requirement: Title scene shows the server status
The title scene SHALL show whether the server is reachable.

#### Scenario: Server reachable
- **WHEN** the game starts and the server answers
- **THEN** the title scene shows that the game is connected and the server's version

#### Scenario: Server not reachable
- **WHEN** the game starts and the server does not answer
- **THEN** the title scene still appears and says that the server is not reachable

### Requirement: Separate frontend and backend
The frontend and the backend SHALL run as separate containers, and browsers SHALL reach both through the address of the frontend only.

#### Scenario: API request through the frontend
- **WHEN** a browser requests a path under `/api/` from the frontend
- **THEN** the frontend forwards the request to the backend and returns its answer

#### Scenario: Backend does not deliver the game
- **WHEN** a client requests `/` directly from the backend
- **THEN** the backend answers 404

### Requirement: Configuration through the environment
The frontend container SHALL take the address of the backend from an environment variable, so that the same image runs in every installation.

#### Scenario: Different backend address
- **WHEN** the frontend container starts with another backend address set
- **THEN** it forwards `/api/` to that address without a new build

### Requirement: Server information
The backend SHALL report its name, version and commit at `GET /api/info`.

#### Scenario: Release build
- **WHEN** a client requests `/api/info` from a backend built as version `1.2.3`
- **THEN** the answer is 200 and contains the version `1.2.3` and the commit it was built from

#### Scenario: Unknown path
- **WHEN** a client requests an unknown path under `/api/`
- **THEN** the answer is 404

### Requirement: Health of each part
Each part SHALL report its own health on a path of its own, without internal details.

#### Scenario: Backend is healthy
- **WHEN** the backend has started and its health path is requested
- **THEN** it answers 200 with the status `UP`

#### Scenario: Frontend without backend
- **WHEN** the frontend's health path is requested while the backend is not reachable
- **THEN** the frontend answers 200, because it can still deliver the game

### Requirement: WebSocket through the frontend
The frontend container SHALL forward WebSocket connections at `/api/play` to the backend.

#### Scenario: Connect through the frontend
- **WHEN** a browser opens a WebSocket connection to `/api/play` at the address of the frontend
- **THEN** the backend accepts it and greets the player

### Requirement: Page has an icon
The page SHALL name an icon that shows the mill with its wheel, for the browser tab and for the home screen of a phone.

#### Scenario: Open the page in a tab
- **WHEN** a player opens the game in a browser tab
- **THEN** the tab shows the mill

### Requirement: Game can be put on the home screen
The frontend SHALL deliver a web app manifest with name, colours and icons, also for round icons. Opened from the home screen, the game SHALL run without the bars of the browser.

#### Scenario: Open from the home screen
- **WHEN** a player puts the game on the home screen of a phone and opens it there
- **THEN** it has the mill as its icon and the name "Mühlhausen", and shows no address bar

### Requirement: Sign-in window is completely visible
The window for signing in SHALL stand below the logo. If both do not fit, the logo SHALL leave the screen for as long, and the window SHALL be completely visible.

#### Scenario: Sign in on a phone held sideways
- **WHEN** a player taps to play and holds the phone sideways
- **THEN** the whole window with all fields is on the screen

### Requirement: The game keeps its pace with few frames
The game SHALL move everything by the time that a frame really took, from the first frame on and also while its window does not have the focus. One frame SHALL count for a tenth of a second at most, so that nothing jumps after a pause.

#### Scenario: Slow phone right after the start
- **WHEN** the game shows twelve frames in a second and the player walks as soon as the village appears
- **THEN** the character gets as far in a second as on a fast device

#### Scenario: Pause of the browser
- **WHEN** a single frame takes two seconds
- **THEN** the character moves on by a tenth of a second
