## MODIFIED Requirements

### Requirement: The game measures itself on a device

The admin menu SHALL offer a measurement that needs no further touch: the same flight over the village, near and from as far away as possible, in an evening thunderstorm at full and at half the drawing size, and on a sunny summer day at full size, each after a new start of the page. At the end it SHALL show the frames per second, the longest frame, the stutters, the work and the highest memory of each flight as one text to copy. It SHALL change nothing for other players, and SHALL put the drawing size and the address back.

#### Scenario: Measure on a phone

- **WHEN** an admin chooses "Messen" and lays the phone down
- **THEN** after about four minutes the results of all flights are on the screen and can be copied

#### Scenario: The browser closes the page

- **WHEN** the browser reloads the page during a flight because it takes too much memory
- **THEN** the measurement goes on with the next flight, and the result says that the page was closed

#### Scenario: Stop it

- **WHEN** the admin stops the measurement
- **THEN** the game starts as it was before
