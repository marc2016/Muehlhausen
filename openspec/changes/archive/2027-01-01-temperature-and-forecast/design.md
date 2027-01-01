# Design

- The weather already follows from the time alone, so the forecast looks up the same function for moments to come. It is exact and needs no server.
- Hours and days go by the clocks of the village. With short days an hour of the village is a few real minutes, and the weather is looked up for just those.
- `VillageClock.weatherOf` now takes the season from the clocks that players see, as the map does, and not from the slower one of the weather.
- One `Intl.DateTimeFormat` is kept per time zone, because a forecast reads the clock more than a thousand times.
- On small screens the sign has two rows upright, so that the mini map does not move from street to street, and one row sideways.
