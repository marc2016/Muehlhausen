# Design

## Drawing

`Look` has a flag `child`. `person` draws the grown-up and then takes rows out of trunk and legs and columns out of everything below the head, before the outline is drawn. The head stays as large as it is, which is what makes it a child, and pixels stay whole. Each haircut and piece of clothing is still drawn only once.

Everything that is placed from the feet, such as names, umbrellas, devices and their sparks, moves down by `SHORTER`. Riders get a shorter body model; their legs still reach the pedals.

## Avatar

The age is one more part with a number, and 0 is the grown-up, so figures from before stay as they are. The beard that was chosen is kept but not shown while the figure is a child. The button for a random figure leaves the age alone.

## Village

Children have a list of their own beside `PEOPLE`. Whoever drives, rides a bus, helps or clears snow is chosen from `PEOPLE` by number, so children never are. In the dark no new children come, and those out of view go home.
