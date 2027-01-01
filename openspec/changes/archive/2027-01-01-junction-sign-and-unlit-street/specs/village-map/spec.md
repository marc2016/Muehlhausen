# Spec Delta: village-map

## MODIFIED Requirements

### Requirement: Traffic signs look like the real ones

Traffic signs SHALL have the shape, the colours and the symbols of the German road traffic regulations. Figures and names on signs SHALL be readable and look the same in every browser.

#### Scenario: Read the signs

- **WHEN** a player looks at a warning sign, a speed limit, a stop sign or the sign of a bus stop
- **THEN** they recognise the real German sign

#### Scenario: Signs with small figures

- **WHEN** a player looks at the sign of a home zone, of road works, of a zebra crossing, of children or of walkers
- **THEN** arms, legs, wheels and stripes can be told apart

#### Scenario: The X of right before left

- **WHEN** a player looks at the sign for right before left
- **THEN** its X is the same on both sides and lies in the middle of the white triangle

### Requirement: Lamps and signs leave the pavement free

Street lamps SHALL stand behind the pavement and not in its middle wherever there is room. A lamp or a sign SHALL stop a player only at its post.

#### Scenario: Walk past a lamp

- **WHEN** a player walks along a pavement with street lamps
- **THEN** they pass each lamp without leaving the pavement

#### Scenario: A sign near a tree

- **WHEN** a tree stands at the edge of the road near a traffic sign
- **THEN** the tree does not hide the sign

#### Scenario: A street without lamps

- **WHEN** a player walks up the northern part of the street Mühlhauser Berg
- **THEN** no street lamps stand there, as in reality
