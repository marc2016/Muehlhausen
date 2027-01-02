## ADDED Requirements

### Requirement: Jobs of the ambulance

The driver of an ambulance or the emergency doctor's car SHALL be offered to help somebody beside a street who has sprained an ankle, feels dizzy or was stung. The patient SHALL be treated on foot step by step, with the vehicle nearby. Nobody SHALL be badly hurt.

#### Scenario: Treat a sprained ankle

- **WHEN** the player stands beside the patient with the ambulance nearby and presses the button for each step
- **THEN** the patient gets a bandage, stands up and thanks the player, who is paid

#### Scenario: The ambulance is too far away

- **WHEN** the player wants to begin without an ambulance or doctor's car nearby
- **THEN** the game says that it has to come closer

### Requirement: Take a patient to the hospital

Within reach of the hospital of Unna the driver of an ambulance SHALL also be offered to take somebody there. The patient SHALL ride along, and the game SHALL lead to the hospital.

#### Scenario: Bring somebody to the hospital

- **WHEN** the patient is in the ambulance and the player stops in front of the hospital, gets out and presses the button
- **THEN** the patient goes in, and the job is paid

#### Scenario: Far from the hospital

- **WHEN** a player drives an ambulance in Mühlhausen
- **THEN** only patients who are treated on the spot are offered

### Requirement: Jobs begin in the town of Unna

Whoever drives a vehicle of the police, the ambulance service or the fire brigade in the town SHALL be offered jobs there, close to where they are.

#### Scenario: Start at the police station

- **WHEN** a player gets into the police car at the police station of Unna
- **THEN** a job in the streets around is offered
