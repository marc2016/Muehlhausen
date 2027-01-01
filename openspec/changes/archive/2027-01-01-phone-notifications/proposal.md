# Show notifications of the phone with buttons to act on them

Issue: #411

## Why

The phone holds what is new, but tells of it in different places or not at all: chat messages have a display of their own, a called vehicle is announced like any text, and a friend who comes into the village is only noticed by looking. The owner asked for notifications and chose the draft with buttons.

## What Changes

- A notification slides out of the button of the phone for some seconds. It has up to two buttons, such as "Hinführen" and "Antworten". The keys 4 and 5 press them.
- It tells of messages in the chat, friends who come into the village, called vehicles that are there, thalers from admins and new tasks.
- The phone keeps a list of them, as long as the game is open.
- In the options players choose for each topic whether it shows, only counts or stays silent. This replaces the switch for new chat messages.
- The number on the button of the phone counts what is new and no longer all open tasks.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `phone`: notifications, their list and the choice per topic; what the number on the button means
- `chat`: new messages are notifications

## Impact

- `frontend/src/phone/news.ts` and `banner.ts`, the options of the phone, and the places that tell something. Nothing changes on the server.
