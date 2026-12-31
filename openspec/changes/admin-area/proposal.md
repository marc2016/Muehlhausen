# Proposal

Issue: #102

## Why

Marc wants to manage the game without playing it, in a comprehensive and well designed admin area. Players who forgot their password have to ask an admin today, because accounts have no mail address, and Marc wants to be able to send mails.

## What Changes

- A new page `/admin/` beside the game: overview, players, mails, village, notes, settings and a log. Moderators see the overview and the players only.
- Players may add a mail address when they register or later, and confirm it with a link. The address is optional.
- "Forgotten password": a link by mail leads to a page where the player sets a new one.
- Admins write mails to one player, to everybody who wants news, or to everybody with an address, and see what became of them.
- The list of players inside the game is replaced by a link to the admin area, which can do more.
- The mail server is set in `.env`. Without one the game works as before and the forms for mail are hidden.

### Assumptions (chosen without asking, easy to change)

- The mail address stays optional. It counts only once it is confirmed.
- News need the player's consent, and every such mail has a link that ends them.
- Moderators do not see mail addresses.
- The log names what admins did for 180 days.

## Capabilities

### New Capabilities

- `admin-area`: the page for admins outside of the game.
- `mail`: mail addresses, forgotten passwords and letters to players.

### Modified Capabilities

- `accounts`: accounts are managed in the admin area; admins can also rename and sign out players and send a link for a new password.
- `server-installation`: settings for a mail server.

## Impact

- **Backend**: new `Mailer`, `Addresses`, `Letters`, `AdminController` and `AdminLog`; more in `UserController`; migration `V4__mail_and_log.sql`.
- **Frontend**: two more pages, `admin/` and `konto/`, built by the same Vite project and served by the same container.
- **Dependencies**: `spring-boot-starter-mail`.
- **Settings**: `MUEHLHAUSEN_PUBLIC_URL` and `MUEHLHAUSEN_MAIL_*`, all optional.
