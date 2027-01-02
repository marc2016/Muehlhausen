## ADDED Requirements

### Requirement: Helpers are ready before the map opens

The game SHALL start the helpers that draw the ground and work out the shapes of vehicles when the page opens, and SHALL give them what is seen first at the start. What is not needed to show the village, such as the view from above, SHALL wait until the village is shown. Where helpers cannot be started, the game SHALL do their work itself.

#### Scenario: The player taps as soon as the title is there

- **WHEN** the map is being built
- **THEN** the helpers draw the ground around the start meanwhile

#### Scenario: Another kind of vehicle is parked near the start

- **WHEN** a kind that the helper does not prepare is parked near the start
- **THEN** a test fails

#### Scenario: The mini map at the start

- **WHEN** the village has just appeared
- **THEN** the mini map is filled in shortly afterwards, without delaying the village
