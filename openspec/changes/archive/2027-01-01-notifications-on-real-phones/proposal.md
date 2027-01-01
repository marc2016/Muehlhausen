# Send notifications to real phones while the game is closed

Issue: #412

## Why

The owner wants the notifications of the phone in the game on the real phone, too, so that friends find each other in the village without having the game open.

## What Changes

- In the options of the phone players with an account let their device tell them when a friend comes into the village or writes to friends, each with its own switch.
- The server sends these notifications with Web Push to browsers whose game is closed.
- A message to friends also reaches those who are not in the village but get notifications.

## Capabilities

### New Capabilities

- `push-notifications`: who gets which notification while the game is closed, and how players switch it

### Modified Capabilities

- `chat`: messages to friends reach their phones

## Impact

- Backend: tables `push_key` and `push_device` (migration V16), `Pushes.java`, `PushClient.java`, `PushCrypto.java`, `PushController.java`; `Village.java` tells of arrivals and messages.
- Frontend: `public/sw.js`, `frontend/src/phone/push.ts` and `push-panel.ts`.
- The backend needs a way to the internet.
