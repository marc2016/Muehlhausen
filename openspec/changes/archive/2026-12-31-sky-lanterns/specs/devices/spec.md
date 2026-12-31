## ADDED Requirements

### Requirement: Sky lantern

The bag SHALL hold a sky lantern that never runs out. The button SHALL first light it and then let it go. Others SHALL see it in the player's hand, with its colour and whether it is lit. The next lantern SHALL have another colour.

#### Scenario: Light and let go

- **WHEN** a player with the lantern in hand presses the button twice
- **THEN** the lantern first glows in the hand and then rises

#### Scenario: Put away

- **WHEN** a player takes another device while the lantern is lit
- **THEN** it goes out and does not rise
