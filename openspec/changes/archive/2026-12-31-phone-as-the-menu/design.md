## Context

The menu held tiles, and the map, the list of tasks and the chat were windows of their own with different frames.

## Decisions

- **One case for all.** `onPhone(title, content)` shows any element on the phone and tells it when it is gone. So there is only one way back, one way out and one place that looks after the keyboard. Drawing the case around each window was the alternative.
- **Apps register themselves** with `addApp`, as tiles did before, and may say how much waits in them. The button of the phone shows the sum.
- **Long forms stay windows**: the account, notes, the admin menu and the tents are only started from the phone.
- **The large map stays on large screens**, because the owner wanted to see more of it there (#221).
- **At most three quick buttons**, because more would cover the controller on the smallest phones. There they stand in a row, and only the first is shown while there is a job. The browser remembers them, as it does the hidden displays.
- **Skateboard and skates ride off with one tap**; the next tap packs them up. Other things from the bag are taken in hand or put away.

## Risks / Trade-offs

- [On a computer some things have two ways, such as the sound] → The old buttons stay until the owner says otherwise.
