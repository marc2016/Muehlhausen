# Design

## Context

`Mailer` reads `MUEHLHAUSEN_MAIL_*` and `MUEHLHAUSEN_PUBLIC_URL` once at the start. Many installations have them in `.env` already.

## Decisions

### One row replaces all of `.env`

The table `mail_setting` has at most one row. If it is there, it counts and `.env` does not; nothing is mixed, so that it is always clear which settings are in use. The form begins with the settings in use. Deleting the row goes back to `.env`.

### Settings change while the server runs

`Mailer` keeps all that belongs to the settings in one object that never changes and swaps it on saving. A mail that is on its way still uses the former one. Letters wait while there is no mail server and go out once there is one.

### The password does not come back

The answer only says whether there is one. An empty field keeps it, but not when the server or the user changes or the encryption is switched off: otherwise somebody in an admin's session could send the password to a server of their own.

### The password is readable in the database

The server has to send it to the mail server, so a hash does not do. A key to encrypt it would have to lie on the same machine, beside the database, and would protect little. Backups contain it, as they contain `.env`.

### Passkeys keep `MUEHLHAUSEN_PUBLIC_URL`

They belong to a domain for good. The address in the form is only for the links in mails.

## Risks

- An admin can make the server connect to any address and reads the error. Admins run the server, so this is accepted.
