# Parcel rounds

## Purpose

Lets players deliver parcels and letters with the vehicles of the post.

## Requirements

### Requirement: The player delivers parcels and letters
Whoever drives the parcel van or the postman's bicycle SHALL be offered a job with parcels or letters for up to five houses. No round SHALL begin by itself. The player SHALL be led to one door after the other, and hand over by standing there on foot while the vehicle is close by.

#### Scenario: A parcel is handed over
- **WHEN** the player has parked the van near the house and walks to its door
- **THEN** the parcel lies at the door and the player is led to the next house

#### Scenario: The vehicle is too far away
- **WHEN** the player stands at the door but the vehicle is more than 45 m away
- **THEN** nothing is handed over and the player is told to park closer

#### Scenario: The driver has the vehicle again
- **WHEN** the vehicle was fetched during a round
- **THEN** the job is over without pay
