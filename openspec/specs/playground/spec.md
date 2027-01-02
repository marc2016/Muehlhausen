# playground Specification

## Purpose

Play on the swings, the slide and the other pieces of the playgrounds in Mühlhausen and Uelzen, alone, with others and with the children of the village.

## Requirements

### Requirement: Play on the playground

On swings, seesaw, roundabout, spring riders, slide and the hut on stilts of a playground the player SHALL be able to play with one button and to get off again with a button or by walking away. Each seat SHALL hold one figure. Other players SHALL see it.

#### Scenario: Swing

- **WHEN** the player stands at a free swing and presses "Schaukeln"
- **THEN** the character sits on it and swings ever higher until it gets off

#### Scenario: Go down the slide

- **WHEN** the player presses "Rutschen" at the ladder
- **THEN** the character climbs up, slides down and stands at the lower end

### Requirement: Children play on the playground

By day and without rain, children of the village SHALL play on the playground that is nearest to the player, except on the one of the school, which belongs to its pupils. They SHALL leave at least one free seat of every kind, and where there is a seesaw one SHALL sit on it. They SHALL NOT appear or vanish in view.

#### Scenario: Alone at the seesaw

- **WHEN** a player without company presses "Wippen" at the seesaw by day
- **THEN** a child on the other end seesaws with them

### Requirement: Playgrounds lie where the village has them

Besides the one at the Uelzener Hellweg there SHALL be a playground at the Mühlpfad, between its hedges and open to the path, and one at the Dreishofstraße in Uelzen, with the pieces that the aerial image shows. Both SHALL be places to be led to.

#### Scenario: Visit the playground at the Mühlpfad

- **WHEN** a player walks along the Mühlpfad to the hedges beside the Zur Kölke
- **THEN** a gap in the fence leads to a hut on stilts, a slide, swings, a seesaw and a roundabout

#### Scenario: Visit the playground at the Dreishofstraße

- **WHEN** a player enters through the gap in the fence at the Dreishofstraße
- **THEN** a slide on sand, little horses, swings and benches stand on the lawn

### Requirement: Playing is kept

Whoever loads a game that was left on a piece of a playground SHALL still be on it.

#### Scenario: Reload the page on a swing

- **WHEN** a player sits on a swing and loads the page again
- **THEN** the game starts and the character sits on the same swing
