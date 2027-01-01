# Design

## Context

Passers-by, residents at home, the post and those who clear the pavement each had a list of their own. Only two of them looked at the hour, with different limits, and none at the date.

## Decisions

- **One place for all words.** `greetings.ts` holds the lists. A line can have a condition on the hour, the date, the light, the temperature or the weather.
- **Everything follows from the clock of the village**, so that the words also fit when an admin sets the time or the season. The season is the one the village shows; special days go by the date.
- **Several lists, each with a chance**: storm, rain, special day, what the speaker is doing, season, and last the time of day, which always has something. So the seasonal lines stay a spice and do not replace the plain greeting.
- **At home the time is fixed on entering**, as is the company.

## Risks

- A line can contradict what is seen, such as heat in the rain. Lines about heat, light and sunshine therefore ask for the temperature, the sun and the clouds.
