## ADDED Requirements

### Requirement: Players share the footballs

All players SHALL see the same balls in the same places and SHALL be able to kick each of them. Whoever joins later SHALL see where the balls are. The server SHALL leave out kicks far from the player and kicks that come too often, and SHALL let nobody pick up the ball of another player.

#### Scenario: Pass

- **WHEN** a player shoots a ball towards another player
- **THEN** the other sees it coming and can shoot it back

#### Scenario: Join later

- **WHEN** somebody joins after a ball was kicked away
- **THEN** they see it where it lies now
