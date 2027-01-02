# Design

## Villagers on the platforms, not figures of their own

The travellers of the station of Unna (#659) are anonymous, and their place follows from the clock. At the small stations the people are the passers-by of `Life`, as at the bus stops: they live behind a door, greet, and are not at home while they are away. So, as with all passers-by, each player sees their own.

`Platforms` (`map/platforms.ts`) holds both platforms of Mühlhausen, Mühlhausen Nord and Uelzen. It looks once for the way from the street to either end of a platform and keeps the shorter one that stays on its side of the track. This place works like the door of a house: passers-by know already how to walk to one and how to leave from one.

## Plans

A trip in `plans.ts` may have `rail`. Two of five commuters have it, and a trip to the town that is put where the other plans leave room for it. Without a station within 700 m of the home, such a trip looks as the way to work did before.

## Getting in and out

When a train stands, people get out first and then those who wait walk to the nearest door. Whoever is too far away takes the next train. The place at a door is just so far from the track that the train does not push people aside. While a station is in view, whoever comes home by train gets out there instead of coming along the street.

## Not done

- People take whichever train comes, not the one to a certain place.
- Nobody who gets in is looked for again at another station.
