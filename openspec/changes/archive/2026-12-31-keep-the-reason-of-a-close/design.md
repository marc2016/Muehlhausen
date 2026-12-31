# Design

- **Cause**: Tomcat waits 50 ms for a message in flight before it gives up on a close other than 1000, and when the socket's own thread closes, it looks again only every 50 ms. One message at the wrong moment is enough, and the browser sees 1006. With a server that sends all the time, 49 of 400 closes lost their reason, and none with one second.
- **Closing through the player's decorator does not help**: it does not wait for a message in flight either.
- **One second**: long enough for several tries, short enough that a dead connection does not hold up the messages to others for long.
