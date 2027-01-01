# Proposal

Issue: #473

## Why

The mails of the game are plain: a brown bar with the name and some text. Marc wants them to show the logo and look better.

## What Changes

- Every mail begins with the village street and the logo, in the season that the village has at that moment.
- The subject is the heading, the link is a button in the colours of the game with the address in words below it, and the end links to the game.
- The mail that confirms an address greets the player.
- The preview in the admin area looks like the mail.

### Assumptions (chosen without asking, easy to change)

- The picture follows the season of the village, also when an admin has chosen it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mail`: how mails look.

## Impact

- **Backend**: `Mailer`, `VillageTime`, the texts in `Addresses`, four pictures in `resources/mail/`.
- **Frontend**: the preview in `admin-area/mails.ts`.
- **Dependencies and settings**: none. Each mail grows by about 180 kB.
