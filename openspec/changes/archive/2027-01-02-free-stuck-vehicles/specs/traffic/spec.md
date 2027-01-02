## MODIFIED Requirements

### Requirement: Cars get around what blocks their lane
Where a burst pipe, a parked vehicle or other work blocks a lane, cars SHALL drive around it as soon as nobody comes the other way, and until then SHALL wait so far away that they can steer around it. Whoever stands too near SHALL go back first, and those behind make room. Whoever has begun to swing out and then waits for somebody who waits for them SHALL go back into their lane. Who is on the other lane already SHALL go first. The post, craftspeople, sweepers and the winter service SHALL get around such a hole, too. Cars SHALL NOT set out right in front of it.

#### Scenario: Burst pipe with oncoming traffic
- **WHEN** cars come to a burst pipe from both sides
- **THEN** those on its side wait some way in front of it, drive around it once the other lane is free, and no queue stays there

#### Scenario: A pipe bursts right in front of a car
- **WHEN** a car stands so near to the hole that it cannot steer around it
- **THEN** it goes back a bit and then drives around it

#### Scenario: Somebody comes while a car swings out
- **WHEN** a car has stopped half in the other lane beside a burst pipe and others keep coming there
- **THEN** it goes back into its lane, lets them pass and drives around the hole at the next gap
