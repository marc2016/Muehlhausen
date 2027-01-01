# Design

## Storeys

`storeysOf()` returns one `Interior` for each storey, lowest first. All have the same outline, so stairs on one storey meet those of the next. Each is furnished from a seed made of the building and the storey, so a home is the same on every visit and nothing is stored. A scene shows one storey at a time and draws it when it is first needed.

## Stairs

Flights stand at the back wall at both ends, alternating by storey, so that one crosses a storey to go on. Walking up against a flight takes it. One arrives a little in front of the furniture beside the stairs, and the stairs only work again once the player has let go of the direction; otherwise somebody who keeps walking would fall back at once. Who walks up right beside a flight is drawn to its middle, because hitting a narrow opening with a joystick is hard.

## Rooms

`rooms.ts` says for every kind of room what it must have, what it may have, and what hangs on the walls and lies on the floor. A children's room draws a theme, and siblings get different ones. Every piece is placed only where all rooms can still be reached.

## Residents

Spots and residents carry a storey. A way to another storey leads over the stairs, and only those on the storey of the player are drawn and can be met.
