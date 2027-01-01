# Design

- The place of each group of houses is found as before, on whole metres. Only if its walls or eaves then cross the exact outline of street and pavement, it takes the shortest step that clears them without losing room; of steps of the same length, the one that leads away from the street.
- Groups that are already clear stay where they are, so the map changes only around the houses at fault.
- Saved games name a house by its number, so a step or a cut that would change the number of its parts is not taken.
- If no step helps, `cut` takes away the strips along the sides that are above the pavement, as few as possible.
- Alternative: fractions of a metre as positions. Collisions, doors, gardens and the drawing code all count in whole metres, so this would touch far more than the fault is worth.
