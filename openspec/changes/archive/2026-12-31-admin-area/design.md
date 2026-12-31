# Design

## Context

The backend has accounts with roles and sessions in a cookie, without mail. The game is one page in the frontend container. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** manage everything from a phone or a computer without loading the game; no new container; nobody can find out through the forms who has an account.

**Non-Goals:** editing the text of the automatic mails, attachments, receiving mail, a sign-in with other services.

## Decisions

### A second page of the same frontend, without a framework

Vite builds `index.html`, `admin/index.html` and `konto/index.html`. The admin page does not load Phaser. It has the same origin, so the session of the game counts there too. A framework would be a second way to build forms in this project.

### The server checks every request

The page only hides what a role may not do. Each request asks for the role again, as everywhere else.

### The mail server is a setting of the server

It is in `.env` like the other secrets, so its password is not in the database, and no page shows it. The admin area shows which settings are missing and sends a test mail with the answer of the mail server. The mail library's own settings are not used, because they would make the container unhealthy whenever the mail server is away.

### Links are built from a setting

`MUEHLHAUSEN_PUBLIC_URL` gives the address in mails. Taking it from the request would let anybody have links to a foreign site sent out.

### Tokens

A link holds a random text whose hash is in the database: one hour for a password, two days for an address. It stands behind `#`, so it is not sent to the server with the page nor to other sites, and it works once. A new password ends all sessions and all other password links.

### An address counts once it is confirmed

Everybody has to enter one, but only the link shows that it is right. So a mistyped address never gets a link that opens the account. When a confirmed address is changed, the former one counts until the new one is confirmed. A confirmed address belongs to one account; one that is only claimed does not keep its owner from using it. The registration does not say that an address is taken, only the link does, which nobody but its owner gets.

### The nickname is the name

The name of an account was always freely chosen, so it becomes the nickname and stays unique. Names hold no `@`, so one field takes either when signing in.

### No password for the first address

Accounts from before give an address without the password. They may have been signed in for months, and must not lose their game because they forgot it. Replacing an address needs the password.

### Asking for a link gives nothing away

The answer is the same whether the account exists or not, and the mail is sent afterwards by another thread. An account and an address each get at most three such mails an hour.

### Two ways to send

Mails with a token go out from memory at once: their text is a secret and must not be in the database. Letters of admins are stored with one row for each recipient and sent one after the other, with two more attempts, so they survive a restart. They have a thread of their own, because the scheduler moves the players ten times a second.

### The log stores ids, not names

It refers to accounts, so deleting an account also removes its name from the log.

## Risks / Trade-offs

- [The provider's limit for mails] → Letters go out at two a second at most; what fails is shown and can be sent again.
- [A letter is sent twice when the server stops between sending and noting it] → At most one recipient; accepted.
- [No mail server is set] → The admin area says what is missing, and admins can still set a random password.
