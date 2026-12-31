# Proposal

Issue: #384

## Why

Marc wants to set up the mail server in the admin area. So far it can only be done in `.env` on the machine, followed by a restart.

## What Changes

- The settings page of the admin area has a form for the address of the game, the mail server, port, encryption, user, password and sender. Saving takes effect at once, without a restart.
- The password is never shown again. Without a new one, the stored one stays.
- The settings in `.env` still work. What is saved in the admin area replaces all of them, and a button goes back to them.
- The log says who changed the settings.

### Assumptions (chosen without asking, easy to change)

- Only admins may do this, not moderators.
- The password is stored readable in the database, just as it stands readable in `.env` on the same machine.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mail`: works without a mail server until an admin sets one up.
- `admin-area`: the settings page sets up the mail server.

## Impact

- **Backend**: `Mailer`, `Letters`, `AdminController`, a migration with the table `mail_setting`.
- **Frontend**: `mail-server.ts`, `settings.ts` and `mails.ts` in `admin-area/`.
- **Dependencies and settings**: none.
