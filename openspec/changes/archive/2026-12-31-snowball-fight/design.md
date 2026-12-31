# Design

## Only throws are sent

A throw is a place and a speed. The flight always takes the same time, so each game draws the same way from these four numbers and nothing more has to be sent. The server passes a throw on to all others nearby and keeps nothing.

## Each game sees its own hits

Others are shown a little late, so two games can disagree about a close hit. A player is told that they were hit only by their own game, where they see the snowball come and can dodge it.

Passers-by are different people in each game. The snowballs of other players therefore fly past them, and what passers-by throw is not sent.

## The device button

The snowball is a device. While it is in hand, the button forms one and then throws it. With empty hands the button had nothing to do, and neither did it with the torch switched off by day. There it now forms a snowball if snow lies within reach, which also takes the snowball in hand. So nobody needs the bag for it, and no new button stays on small screens.

## Limits

The server takes a throw only from within 15 metres of the player, with up to 300 units per second, and 40 throws in ten seconds for each connection. What is too much is left out; what has the wrong form closes the connection, as with all messages.
