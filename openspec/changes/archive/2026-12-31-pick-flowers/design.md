# Design

## Context

Wild and garden flowers follow from the place alone (`flora.ts`) and are not stored. The bag, the device in hand and the saved game exist.

## Goals / Non-Goals

**Goals:** pick what one sees, and carry a bouquet that shows exactly these flowers.

**Non-Goals:** giving or selling bouquets, vases, wilting, picking shrubs or planted flowers.

## Decisions

- **Picked flowers are kept in the browser** with the time, not on the server. Hundreds of flowers for each player would crowd out the shared marks, and nobody misses a flower that another one picked, as with the finds.
- **The bouquet is a device** at the end of `DEVICES`, so it is chosen, shown and sent like the others. The bag offers it only when there is one.
- **The kinds of flowers have fixed numbers** in `FLOWERS`, and `gear.flowers` sends up to twelve of them. A server from before drops the field, and then others see a mixed bouquet.
- **Binding mixes the kinds**: one of each in turn, until twelve are in it. Binding again takes the old bouquet apart first, so nothing is lost.
- **Two devices**: loose flowers add up like the food; the bouquet is the one that was changed.
