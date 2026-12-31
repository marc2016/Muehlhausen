## ADDED Requirements

### Requirement: Rocket

The bag SHALL offer rockets and say how many there are. Using one SHALL light its fuse, and then it SHALL rise from the hand, burst above the player and light up the night. Every player SHALL have 10 rockets to begin with, and the number SHALL be kept with the saved game. Other players nearby SHALL see the rocket too.

#### Scenario: Fire a rocket

- **WHEN** the player has the rocket in hand and presses the button for the device
- **THEN** the fuse burns down, the rocket rises and bursts, and there is one less in the bag

#### Scenario: No rockets left

- **WHEN** the player has fired the last rocket and presses the button again
- **THEN** the game says that there are none left

#### Scenario: Get into a car

- **WHEN** the player gets into a car while the fuse burns
- **THEN** the rocket does not rise and stays in the bag
