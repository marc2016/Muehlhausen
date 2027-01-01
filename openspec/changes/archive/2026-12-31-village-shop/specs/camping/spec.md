## ADDED Requirements

### Requirement: Gear from the shop

Only a player who has bought a tent in the village shop SHALL be able to pitch one. The table of a camp SHALL show a camping stove only if the owner of the camp has bought one, also to others.

#### Scenario: No tent yet

- **WHEN** a player without a tent wants to camp
- **THEN** the game says where to get one

#### Scenario: No stove yet

- **WHEN** a player without a stove wants to cook at their own table
- **THEN** the table is empty, and the game says where to get a stove
