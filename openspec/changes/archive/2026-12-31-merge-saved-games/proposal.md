# Proposal

Issue: #153

## Why

Whoever plays with one account on two devices, or in two tabs, can lose finds and errands: the server stores whatever arrives last, also when it comes from a page that was in the background and knows nothing of the newer game.

## What Changes

- The server counts the versions of each saved game. Whoever saves names the version their game is based on. If another one has been saved since, the server refuses and answers with it.
- The game puts both copies together and sends the result. It also looks for news when its page is seen again, before it sends anything.
- **BREAKING**: a page that was opened before the update names no version, so the server no longer stores its game. The game stays in the browser and is put together with the rest once the page is loaded anew.

### Assumptions (chosen without asking, easy to change)

- What was found stays found. The same errand delivered on two devices counts once. Of catches, food, firewood and coins, both changes count. A tent bought on both is paid once.
- Nobody is moved while they play: place and device in hand of each page stay. A page that is opened begins where the account was last.
- A game loaded with an old code still replaces everything, as the game says before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `saved-games`: progress from several devices is put together.

## Impact

- **Code**: `SaveController`, `V8__save_version.sql`, `play/merge.ts`, `play/saves.ts`, `play/play.ts`.
- **API**: header `Save-Version` on `/api/save`; new answers 409 and 428.
