## ADDED Requirements

### Requirement: Deer come to feed

Deer SHALL come to a player on foot who holds feed in hand nearby and SHALL NOT flee from them. The player SHALL be able to feed each of them by touch and by keyboard, which uses up one portion, and to pet them.

#### Scenario: Lure a family

- **WHEN** the player takes the feed in hand within 45 metres of a family and nothing is in the way
- **THEN** the stag, the doe and the fawn come and stand beside the player

#### Scenario: Feed a deer

- **WHEN** a hungry deer is within reach and the player chooses to feed it
- **THEN** it eats, a heart appears above it, there is one portion less, and it is not hungry for a minute

#### Scenario: Put the feed away

- **WHEN** the player no longer holds the feed
- **THEN** the deer are shy again after a while and go back to their meadow

#### Scenario: No deer around

- **WHEN** the player wants to lure deer where there are none
- **THEN** the game says where on the map to find them
