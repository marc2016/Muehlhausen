## MODIFIED Requirements

### Requirement: Passers-by have a daily routine
Passers-by SHALL be outside for a reason that fits the time of day: going to work or coming home from it, walking a dog, taking a walk, shopping in the village shop, or visiting somebody. The reason SHALL come from the plan of that villager for the day. How many are outside at most SHALL depend on the hour and on whether it is a weekday, a Saturday, or a Sunday or holiday.

#### Scenario: On a weekday morning
- **WHEN** the player walks through the village at seven on a weekday
- **THEN** many people are on their way to work or walk their dogs

#### Scenario: Somebody goes shopping
- **WHEN** a passer-by goes shopping
- **THEN** they walk to the village shop, go in, come out with a bag after a while and carry it home

#### Scenario: Somebody walks the dog
- **WHEN** a passer-by walks a dog
- **THEN** the dog walks beside them on a leash, and the player can pet it while its owner waits

#### Scenario: On a Sunday
- **WHEN** it is a Sunday or a holiday
- **THEN** nobody goes to work, and nobody goes shopping in the afternoon

## ADDED Requirements

### Requirement: Every villager has a plan of their own
Every villager SHALL have a plan for the day that says when they are out of the house and what for, and it SHALL be the same in every game. Adults SHALL have a way of life that does not change: commuting to work, an early or a late shift, work in the village with lunch at home, work at a desk at home, keeping the house, or being retired. Children SHALL go to school on school days. The hours of work and school SHALL be the same on every working day. Around them the plan SHALL hold the rounds with the dog of the household, shopping, walks, visits and playing. Nobody SHALL be in two places at once, and no plan SHALL have anybody out between 23:00 and 4:30.

#### Scenario: Meet the same neighbour again
- **WHEN** the player stands at the same door at the same time on two working days
- **THEN** the same person leaves for work on both days

#### Scenario: Shift workers
- **WHEN** it is half past five on a working day
- **THEN** those on the early shift are on their way, and those on the late shift come home after ten at night

#### Scenario: Lunch at home
- **WHEN** somebody works in the village
- **THEN** they come home around noon and leave again after lunch

#### Scenario: The dog's rounds
- **WHEN** a household has a dog
- **THEN** it is walked several times a day by somebody who lives there, at about the same times on every working day

#### Scenario: Say what they are doing
- **WHEN** the player meets somebody on the way to the early shift or on the last round with the dog
- **THEN** their greeting may say so

#### Scenario: At home by plan
- **WHEN** the player enters a home while its plan has somebody at work
- **THEN** that person is not inside
