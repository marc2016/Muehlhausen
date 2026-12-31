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
