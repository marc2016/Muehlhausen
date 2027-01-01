# Design

## Decisions

- **The scooter is an ordinary vehicle** with a fixed place at the pizzeria. It is added last, so that the numbers of all others stay the same. While a player uses it, nothing is delivered, and the app leads to the pizzeria instead.
- **The way is that of called vehicles.** What the sweeper and the scooter share, driving to a place and away again, is in `visit.ts`.
- **Payment at the handover**, so that nothing has to be given back if the scooter does not get through or the player stays away.
- **The oven goes by the clock, the ride by the time spent outside**, as streets stand still while the player is in a house.

## Risks

- Other players do not see the scooter on its way, as with all called vehicles.
