# Spec Delta

## MODIFIED Requirements

### Requirement: Dogs and cats live in the village

Some houses SHALL have a dog or a cat that stays near the house and off the streets.

#### Scenario: Meet a dog

- **WHEN** the player comes close to a dog
- **THEN** the dog runs up to the player as far as it can get, and barks

#### Scenario: Meet a cat

- **WHEN** the player walks up very close to a cat that does not know them
- **THEN** the cat runs away

#### Scenario: Wait for a cat

- **WHEN** the player stands still near a cat for a moment
- **THEN** the cat comes closer and sits down beside the player

## ADDED Requirements

### Requirement: Animals can be petted

The player SHALL be able to pet a dog, a cat or a cow that is within reach, by touch and by keyboard, when not in a vehicle.

#### Scenario: Pet an animal

- **WHEN** the player stands beside a dog, a cat or a cow and chooses to pet it
- **THEN** the player turns to the animal, which stays, and a heart appears above it

#### Scenario: Pet a cat

- **WHEN** the player has petted a cat
- **THEN** the cat does not run away from the player for a while

#### Scenario: Nothing to pet

- **WHEN** no such animal is within reach
- **THEN** the game does not offer petting
