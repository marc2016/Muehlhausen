# Keep the reason when a connection closes

Issue: #228

## Why

Two backend tests fail now and then and hold back pull requests and images. One shows a real fault: when the server closes a connection while a message is on its way, the game often does not get the reason. It then cannot tell that the player has to sign in again or that the village is full, and simply connects again. The other takes a late mail of the test before for its own.

## What Changes

- The server gives the reason of a close one second to get through, instead of the 50 ms that Tomcat gives it.
- The mail tests wait for the mails of the test before.

## Capabilities

### Modified Capabilities

- `multiplayer`: the reason of a close arrives also while messages are on their way

## Impact

- **Code**: `Village.java`, `VillageTests.java`, `MailTests.java`
