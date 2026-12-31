# Design

## Decisions

- **The heights of the map drive the sled.** `GameMap.height` gives the slope below it. Gravity along the direction of travel, friction of snow and drag of the air yield its speed, so every hill works and none has to be built.
- **The slope is from the Mühlhauser Berg to the north-west.** Measured on the map it is the best one near the village: 20 metres down over 186 metres, without a wood, a house or a street in the way, and it starts at the board with the name of the hill.
- **The sled is a vehicle from the bag,** like the skateboard, so others see it and it is drawn like the rest. Only its motion is its own (`vehicles/sled.ts`), as it has no engine.
- **It turns towards the valley by itself** while nobody steers, so that it works without skill.
- **A push of the feet on level ground,** so that nobody gets stuck on a flat piece. It is slower than walking and does not get up a hill.
- **The number of the sled comes after that of the sleigh,** so that the numbers of the others in messages stay.
