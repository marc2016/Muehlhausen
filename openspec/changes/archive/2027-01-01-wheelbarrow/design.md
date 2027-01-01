# Design

## Decisions

- **A wheelbarrow is a vehicle of the fleet.** So others see it move, it stays where it was left, nobody walks through it, and riding along works as in a car. Whoever pushes it is drawn apart from it, as the figure on foot.
- **What lies in it belongs to who loaded it,** as with open trailers, whoever pushes it. Things from the bag are in the saved game under the carrier `barrow`; after loading the game they lie in the next wheelbarrow that the player takes.
- **A heap is a mark.** Its number holds what it is and how many pieces. Things leave the saved load only when their mark is sent, so nothing is lost if the player leaves meanwhile. Who picks a heap up sends `taken`, as with a beer.
- **Where leaves lie follows from the map alone,** the same in every game; a mark `raked` says that a heap is gone for a day.
- **Old pages know neither kind of mark** and leave them out, as they do with all unknown kinds.
