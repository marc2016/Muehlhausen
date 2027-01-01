## ADDED Requirements

### Requirement: Errands show the way

While the player carries something for an errand and has chosen no other place, the game SHALL show the way to its destination on the ground and on the maps, and the signpost SHALL show the direction and length of that way.

#### Scenario: Carry a parcel on foot

- **WHEN** a player accepts an errand and walks
- **THEN** arrows on the ground lead to the door of the receiver

#### Scenario: Choose another place meanwhile

- **WHEN** a player with an errand is led to another place and arrives there
- **THEN** the way of the errand is shown again

#### Scenario: Deliver or give up

- **WHEN** the errand is delivered or given back
- **THEN** its way disappears

### Requirement: The way is easy to see on foot

On foot the arrows SHALL stand out from pavements and paths.

#### Scenario: Walk on a pavement

- **WHEN** a player is led along a grey pavement
- **THEN** the arrows have a dark edge
