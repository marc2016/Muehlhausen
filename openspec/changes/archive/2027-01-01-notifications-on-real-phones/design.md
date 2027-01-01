## Decisions

- **Web Push without a new library.** The standards (RFC 8291 and 8292) need only what Java brings; the example of the standard is a test. The server makes its key at the first start, so there is nothing to set up.
- **Only friends both ways** hear of each other. A contact is added without asking, so otherwise a stranger could follow when somebody plays.
- **Only whoever is not in the village** is told; the others see it in the game.
- **A device belongs to a session.** Signing out, a new password or a block ends the session, and with it the notifications. The game tells the server again at its next start.
- **Somebody has come** if they were away for ten minutes. After a start of the server everybody comes back at once, which counts as no arrival.
- **Requests only go to the known push services.** The address comes from the browser, and the server must not be led to others.
- **At most ten messages in ten minutes** from one friend to another reach the phone.
- **The service worker only shows notifications.** It keeps no files, so the game never runs in an old version because of it.

## Risks / Trade-offs

- [iPhones and iPads can do it only from the home screen] → The options say how to put the game there.
- [A message that was sent cannot be taken back when somebody is muted] → It is only from friends.
