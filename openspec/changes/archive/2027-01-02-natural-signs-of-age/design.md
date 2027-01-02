# Design

- **Nothing is stored.** Age, moss and ivy follow from the number of a house, so every player sees the same, and the helpers that paint large buildings and the ground need no message.
- **Painted into the picture of the house.** The marks change pixels that are there already, before windows, doors, dormers and solar panels are painted over them. So they never lie on glass or beside the house.
- **Time.** The first draft made a house take three times as long (5 to 15 ms on average, on the canvas of the helpers). Noise for a whole box at once (`cloud`) and reading pixels row by row bring it to about 7.5 ms. A picture is kept once it is painted.
- **Weeds at the kerb** are painted with the ground and only at the closest zoom. From further away they would be single pixels.
