## MODIFIED Requirements

### Requirement: Players keep a list of friends

The phone SHALL have an app "Kontakte" with the player's friends. Players with an account SHALL be able to add others who are in the village to it and to take them off again. The server SHALL keep the list for the account, SHALL refuse the player's own account and accounts that are not in the village, and SHALL take at most 100. The other player SHALL NOT need to agree. The server SHALL tell the player which friends have added them, too.

#### Scenario: Add somebody

- **WHEN** a player taps "Dazu" beside another player in the village
- **THEN** that one is among the friends, also after signing in on another device

#### Scenario: Take somebody off

- **WHEN** a player taps the name of a friend and then "Entfernen"
- **THEN** that one is no longer among the friends

#### Scenario: Deleted account

- **WHEN** the account of a friend is deleted
- **THEN** it is no longer on any list

#### Scenario: Added by both

- **WHEN** two players have added each other
- **THEN** the list that the server sends to each says so
