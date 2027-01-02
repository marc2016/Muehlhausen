# benches Specification

## Purpose

Defines how players sit down on the benches of the village and get up again.

## Requirements

### Requirement: Sit down on a bench
The player SHALL be able to sit down on every bench of the map from close by, with a key or a button, and SHALL then be shown sitting on it. Two players SHALL fit on a bench, and a seat that is taken SHALL NOT be offered.

#### Scenario: Sit down
- **WHEN** the player stands beside a bench and presses E or "Hinsetzen"
- **THEN** the character sits on the bench

#### Scenario: A bench with company
- **WHEN** another player already sits on one half of the bench
- **THEN** the player sits down on the other half

#### Scenario: Sit down while walking
- **WHEN** the player presses E while still holding a key for walking
- **THEN** the character stays seated until the key is let go and pressed again

### Requirement: Get up again
The player SHALL get up by walking, with the same key or with a button, and SHALL then stand at a free place beside the bench.

#### Scenario: Walk on
- **WHEN** a seated player walks in any direction
- **THEN** the character stands up beside the bench and walks on

### Requirement: Sitting is seen and kept
Other players SHALL see who sits on a bench. Whoever loads a game that was left on a bench SHALL still sit there.

#### Scenario: Reload the page
- **WHEN** a player sits on a bench and loads the page again
- **THEN** the character sits on the same bench

### Requirement: Read on a bench
Whoever sits on a bench for ten seconds SHALL take out a book and read it, with pages that turn. The player SHALL be able to take it out at once and to put it away with a button. A book that was put away SHALL stay away until the player sits down again. Other players SHALL see the reader.

#### Scenario: Just sit there
- **WHEN** the player sits on a bench and does nothing for ten seconds
- **THEN** the character takes out a book and reads

#### Scenario: Put the book away
- **WHEN** the player presses "Weglegen"
- **THEN** the character only sits there

### Requirement: Nod off on a bench
Whoever reads or sits on a bench for a while SHALL nod off for some seconds, with closed eyes and a sunken head, and then wake up by themselves. Getting up and the button for the book SHALL wake them at once. Other players SHALL see the sleeper.

#### Scenario: Nod off over a book
- **WHEN** the character has read for 45 seconds
- **THEN** it sleeps for twelve seconds with the book on its lap and then reads on

### Requirement: Benches from north to south

A bench MAY stand from north to south along its street. Whoever sits on it SHALL be seen from the side, also while reading or sleeping, and SHALL get up towards the side that they look to.

#### Scenario: Sit on the Mühlhauser Berg

- **WHEN** a player sits down on the bench on the Mühlhauser Berg
- **THEN** the character sits on it in profile and looks over the street to the west

### Requirement: Benches that face the east

A bench that stands from north to south MAY face the west or the east. Whoever sits on it SHALL look to that side, also while reading or sleeping, and SHALL get up towards it.

#### Scenario: Sit face to face

- **WHEN** two players sit on benches on both sides of a flower bed
- **THEN** they look at each other
