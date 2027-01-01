# Spec Delta: village-map

## MODIFIED Requirements

### Requirement: Signs stand beside the street

Place name signs, street name signs, traffic signs, bus stops and traffic lights SHALL stand beside the street, and neither in water nor on a way. Where there is room, they SHALL stand there with their whole width, and their boards SHALL NOT hang over the street. Traffic signs SHALL stand at the edge of their street, behind the pavement if there is one, on the right-hand side for the traffic they are meant for, and SHALL NOT stand behind the fence of a garden.

#### Scenario: Drive into the village

- **WHEN** a player drives past a place name sign
- **THEN** both posts of the sign stand beside the street, and the car passes without touching it

#### Scenario: Look at a junction

- **WHEN** a player stands at a junction with a street name sign
- **THEN** the post stands beside both streets

#### Scenario: A street with gardens

- **WHEN** a player walks along a street with a traffic sign
- **THEN** the sign stands between the street and the gardens

## ADDED Requirements

### Requirement: Traffic signs look like the real ones

Traffic signs SHALL have the shape, the colours and the symbols of the German road traffic regulations. Figures and names on signs SHALL be readable and look the same in every browser.

#### Scenario: Read the signs

- **WHEN** a player looks at a warning sign, a speed limit, a stop sign or the sign of a bus stop
- **THEN** they recognise the real German sign

#### Scenario: Signs with small figures

- **WHEN** a player looks at the sign of a home zone, of road works, of a zebra crossing, of children or of walkers
- **THEN** arms, legs, wheels and stripes can be told apart

### Requirement: Lamps and signs leave the pavement free

Street lamps SHALL stand behind the pavement and not in its middle wherever there is room. A lamp or a sign SHALL stop a player only at its post.

#### Scenario: Walk past a lamp

- **WHEN** a player walks along a pavement with street lamps
- **THEN** they pass each lamp without leaving the pavement
