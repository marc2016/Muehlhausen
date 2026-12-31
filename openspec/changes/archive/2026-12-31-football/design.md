# Design

## Only kicks are sent

A message holds a ball, its place and its speed. Each game rolls the ball on from there by the same rules, so a rolling ball needs no messages. The server keeps the last kick of each ball in memory and sends it with its age to whoever joins.

Parked vehicles can differ a little between games. The game of whoever kicked last therefore leads: it sends the ball again when it bounces and when it stops. Others glide to the corrected place.

A game ignores the echo of its own kick unless somebody else has kicked in between. Then the order of the server counts, and all end with the same kick.

## Names of the balls

Balls of the pitches have the numbers -1, -2 and so on, in the order of the pitches in `world.json`. A player's own ball has the number of their account, so each account has one.

## Limits

The server takes a kick only within 75 metres of the player, up to 500 units per second, and 100 kicks in ten seconds for each connection. Only the owner can pick up their ball. What is too much is left out; what has the wrong form closes the connection, as with all messages.
