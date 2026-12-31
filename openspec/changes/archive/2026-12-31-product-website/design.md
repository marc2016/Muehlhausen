# Design

## Context

The page is static, changes rarely and is served below `/Muehlhausen/`.

## Decisions

- **HTML and CSS without a build step.** One page needs no tools, and the workflow only uploads a folder. All addresses are relative, so it works below any path.
- **Pictures come from the game itself.** The village at the top is that of the title screen, the vehicles are drawn by the code of the game, the streets are taken from the map. So the page looks like the game.
- **The season of the visitor's date at the top**, as in the game, with buttons for the others.
- **Fonts are part of the page.** Nothing is loaded from other hosts, so no visitor's address goes to anyone but GitHub.
- **No button to play.** There is no public server to link to; the page leads to the installation instead.

## Risks

- Pictures and numbers grow old as the game changes. The page names few numbers: buildings, streets, size of the map, vehicles and the default limit of players.
