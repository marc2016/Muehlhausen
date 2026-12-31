# Design

## Decisions

- **The side comes from the way to the street, not from the images.** For each door the way for a car to the street is measured from the south side and from the north side of the building. The clearly shorter one wins. This works in the whole village; the images served to check it south of Heggeweg.
- **The building keeps its picture from the south.** The view of the game never shows the north side, so a house turned away shows its garden side.
- **The gardens are invented.** Only their place and length, and most trees, follow the data. The borders begin behind the terraces, so that one can walk along a row and nobody is locked in; a test checks that every terrace can be reached.
- **The turning circle is measured by hand** from the aerial image, because the data has only a crooked loop. The build fails if that loop changes.

## Risks / Trade-offs

- [Streets in the east or west] -> A house stays turned to the south unless the way from the north is clearly shorter.
