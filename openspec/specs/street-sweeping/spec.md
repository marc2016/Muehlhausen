# street-sweeping Specification

## Purpose
Blocked gullies in the streets, and the sweepers that free them.

## Requirements

### Requirement: Gullies get blocked
Now and then a gully SHALL get blocked, mostly one at the kerb and sometimes a round cover in the street, the same ones for all players. Leaves SHALL lie on it, and a puddle SHALL grow around it that does not flow over the kerb.

#### Scenario: Come across a blocked gully
- **WHEN** a gully has been blocked for some minutes
- **THEN** a large puddle is on the street around it, and whoever walks or drives through it splashes

### Requirement: Sweepers clean the streets
Street sweepers with yellow lights SHALL drive through all streets all year and free the gullies that they pass. The player SHALL be able to borrow one like any vehicle with a timetable, and another one SHALL stand near the start.

#### Scenario: The sweeper comes by
- **WHEN** a sweeper on its round passes a blocked gully
- **THEN** the leaves are gone and the water runs off within seconds

### Requirement: Players free gullies
A player who drives a sweeper slowly over a blocked gully SHALL free it and SHALL get 5 Taler, once for each gully. It SHALL still be free after the game was loaded again.

#### Scenario: Slowly over the gully
- **WHEN** the brushes are on the gully for about a second
- **THEN** the water runs off and the player reads that the gully is free

#### Scenario: Too fast
- **WHEN** the player races over it
- **THEN** it stays blocked and the player reads that they have to drive slower

### Requirement: Round covers lie in the streets
Round covers SHALL lie at junctions and at regular distances in the paved streets, and SHALL NOT lie on zebra crossings or tracks.

#### Scenario: Walk along a street
- **WHEN** the player walks along a street of the village
- **THEN** there is a round cover about every 45 metres

### Requirement: Blocked gullies are tasks
Every blocked gully SHALL be in the to-do list with its street and its distance, and SHALL leave the open tasks as soon as it is free, whoever freed it.

#### Scenario: The sweeper was faster
- **WHEN** a sweeper on its round frees a gully that is in the list
- **THEN** the task is shown as solved and disappears later

### Requirement: Jobs of the sweeper
The driver of a sweeper SHALL be offered to free the nearest blocked gully, and SHALL be led there after taking the job on. The job SHALL pay no more than freeing a gully without one.

#### Scenario: Take on a gully
- **WHEN** the player gets into a sweeper and presses the button of the offered job
- **THEN** the navigation leads to the nearest blocked gully, and the job is done once it is free

#### Scenario: Someone else was faster
- **WHEN** another sweeper frees that gully first
- **THEN** the game says that it has solved itself, and nothing is paid

### Requirement: Reported gullies stay free
A gully that a called sweeper has freed SHALL still be free for that player after the game was loaded again.

#### Scenario: Load the game again
- **WHEN** a player has had a gully cleared and opens the game anew
- **THEN** there is no puddle

### Requirement: A narrow sweeper cleans the old town
A narrow sweeper SHALL drive through the streets inside the ring of Unna all day, at the same place for all players, and SHALL be lent like the others. Another one SHALL stand at the market.

#### Scenario: Meet it in the old town
- **WHEN** the player stands in front of the narrow sweeper
- **THEN** it waits for a while before it goes on

### Requirement: Brushes take litter and weeds along
A sweeper that a player drives slowly over litter or weeds SHALL remove them, and the player SHALL get what they would get on foot. The driver of the narrow sweeper SHALL be offered this as a job.

#### Scenario: Sweep up litter
- **WHEN** the brushes have gone over all pieces that lie there
- **THEN** the place is clean and the player is paid
