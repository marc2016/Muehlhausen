## ADDED Requirements

### Requirement: Hot cocoa at the lake

While the lake is frozen, the hut at the jetty SHALL sell hot cocoa for 2 Taler to players who stand at its counter on foot. The cup SHALL go straight into the hand of the player. In the other seasons the hut SHALL sell nothing.

#### Scenario: Buy a hot cocoa

- **WHEN** the player stands at the counter in winter, taps "Kakao kaufen" and picks the hot cocoa
- **THEN** they have 2 Taler less and the cup in hand, and can drink it

#### Scenario: Summer

- **WHEN** the player stands at the hut in summer
- **THEN** no cocoa is offered
