# product-website Specification

## Purpose

Defines what the website of the game shows, on which screens it works and how it gets online.

## Requirements

### Requirement: Present the game
The website SHALL show in German what the game looks like, what players can do in it, how it is controlled on phone and computer, and how to install it on a server. It SHALL name the sources of the map data.

#### Scenario: Someone new opens the page
- **WHEN** someone opens the page
- **THEN** the first screen shows the village and the name of the game

#### Scenario: Copy the installation
- **WHEN** the visitor presses the button to copy
- **THEN** the commands of the installation are in their clipboard

### Requirement: Seasons at the top
The village at the top SHALL show the season of the visitor's date, and the visitor SHALL be able to choose another.

#### Scenario: Choose winter
- **WHEN** the visitor chooses winter
- **THEN** the village lies in snow

### Requirement: Every screen
The website SHALL fit on every screen from 320 pixels wide, upright and sideways, without scrolling to the side. Moving pictures SHALL stand still for visitors who ask for less motion.

#### Scenario: Small phone
- **WHEN** the page is opened on a phone 320 pixels wide
- **THEN** all texts and pictures fit into its width

### Requirement: Nothing from others
The website SHALL load nothing from other hosts and SHALL set no cookies.

#### Scenario: Open the page
- **WHEN** the page loads
- **THEN** all requests go to the host of the page

### Requirement: Published from main
The website SHALL be published on GitHub Pages whenever it changes on `main`.

#### Scenario: Change a text
- **WHEN** a change to the page is merged into `main`
- **THEN** it is online without another step

### Requirement: Product video
The website SHALL offer a video that shows the game with music and a German speaker. It SHALL load the video only when the visitor plays it, and SHALL say that music and voice were made with AI.

#### Scenario: Open the page
- **WHEN** the page loads
- **THEN** a picture stands in the place of the video, and the video itself is not loaded

#### Scenario: Play the video
- **WHEN** the visitor presses play
- **THEN** the video plays on the page, with sound and controls
