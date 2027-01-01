## ADDED Requirements

### Requirement: Player drives lorries

The game SHALL have a box lorry, a tipper and a tractor unit for semi-trailers, which the player gets into and drives like cars. They SHALL be slower than cars and need more room in curves. They SHALL stand in the industrial estate, and a box lorry also near the start.

#### Scenario: Drive a lorry

- **WHEN** the player stands beside a lorry and presses E or the button "Einsteigen"
- **THEN** the player sits behind its windscreen and can drive it

### Requirement: Tractor units pull semi-trailers

The game SHALL have semi-trailers with a curtain, a container, a tank and timber. A tractor unit SHALL be able to back under the front of one, to hitch it and to leave it anywhere, by key and by button. Only tractor units SHALL pull semi-trailers, and they SHALL pull nothing else. The trailer SHALL lie on the tractor unit, with the cabin in front of it or behind it as seen by the viewer.

#### Scenario: Hitch a semi-trailer

- **WHEN** the player backs a tractor unit under the front of a semi-trailer and presses F or the button "Anhängen"
- **THEN** the trailer follows the tractor unit and bends in curves

#### Scenario: Wrong vehicle

- **WHEN** a tractor or a car stands in front of a semi-trailer
- **THEN** it cannot be hitched

### Requirement: Tipper pours out soil

The player SHALL be able to raise and lower the body of the tipper, by key and by button. While it is up, the soil SHALL slide out and lie behind the tipper as a heap for some minutes, and the tipper SHALL only creep. An empty tipper SHALL get new soil while it stands beside a heap of soil or sand with its body down. Other players SHALL see the body go up and down.

#### Scenario: Tip

- **WHEN** the player presses G or the button "Kippen" in a tipper with soil
- **THEN** the body goes up, the soil ends as a heap behind the tipper, and the body is empty

#### Scenario: Load again

- **WHEN** an empty tipper stands beside a heap of soil with its body down
- **THEN** its body fills with soil
