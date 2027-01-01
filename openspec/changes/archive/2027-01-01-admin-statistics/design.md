# Design

## Context

`Visits` looks every 20 seconds who is in the village and writes one entry for each visit into the log. These entries carry the player and are deleted after 30 days, or with the account.

## Decisions

### Sums instead of evaluating the log

The log is too short for 12 months and shrinks when an account is deleted. Each look therefore adds to sums by day. They hold no account, so they can stay longer. Each look writes what it has seen at once, so a restart of the server loses at most 20 seconds.

- `stat_day`: how many different players came, and the most at once. The players are counted from the log of that day, and the number never goes down.
- `stat_hour`: time played by day and hour, for the chart of the week.
- `stat_length`: visits by length. A visit starts in the shortest group and moves on as it lasts.
- `stat_ride`: time at the wheel by kind of vehicle.

### The game says what is driven

The server knows vehicles only by numbers that change with the map. The game therefore adds a group such as `car` to its message `move`. The server does not pass it on to other players, and counts a name it does not know as `other`, so nobody can fill the table. Older servers ignore the field.

### Days from the server, months in the browser

The server answers with one entry for each day. For 12 months the page shows the average day of each month, which needs no second request and is easy to test.

## Risks

- With very few players, sums can still hint at who played. Only admins see them, and the log tells them more anyway.
- Whoever leaves the game open counts as playing, as in the log.
