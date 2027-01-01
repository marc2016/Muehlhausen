# Design

## Decisions

- **The round follows from the clock of the server**, so all players see the same posters, apart from those they are just looking at.
- **All lamps move on by one in the list of the season.** That gives every lamp another poster and keeps equal ones far apart without a new search.
- **A due poster waits until its lamp is out of view**, with a margin for the height of the lamp and for what is already in the scene.
- **The large poster has a picture of its own**, drawn from what the game already has, such as cows, vehicles and food, instead of the enlarged small one. It is drawn when it is first looked at.
- **Title and text are text of the page**, so they stay sharp and can be read out. All sizes follow the width of the poster, which follows the screen.

## Risks

- While the poster is open, no key reaches the game. Any key closes it, so nobody gets stuck.
