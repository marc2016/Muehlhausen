## ADDED Requirements

### Requirement: Heaps from wheelbarrows as marks

What a player tips out of a wheelbarrow SHALL be a mark that says what lies there and how much of it. All players SHALL see it for 24 hours or until somebody picks it up. There SHALL be at most 20 of each player; a further one takes the oldest away.

#### Scenario: Somebody picks a heap up

- **WHEN** a player picks up a heap that another one has tipped out
- **THEN** it disappears for all players

### Requirement: Raked gardens as marks

Where a player has loaded the leaves of a garden SHALL be a mark for 24 hours, so that no player sees leaves there.

#### Scenario: Leaves are gone for everybody

- **WHEN** a player loads a heap of leaves in a garden
- **THEN** the heap is gone for all players until the next day
