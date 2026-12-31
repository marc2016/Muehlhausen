# Design

## Context

Accounts, sessions and the form exist since #43, and #102 extends them. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** sign in without typing anything; nothing to configure for an update.

**Non-Goals:** registering without a password, a passkey as a second step after the password, suggestions of passkeys in the name field.

## Decisions

### A library checks the answers

The checks of WebAuthn are many and easy to get wrong. `webauthn-server-core` by Yubico does only that. Spring Security has passkeys too, but only together with its filters, which this server does without. The browser turns the options and answers into JSON itself; browsers that cannot do that yet do not show the button.

### The device knows the name

Passkeys are stored on the device as "discoverable", so the player picks one and enters no name. The device must check the person, because the passkey replaces the password and does not come after it.

### The user handle is the id of the account

The device gives it back when signing in. It says nothing about the person and stays when the name changes.

### The domain

Passkeys belong to a domain. `MUEHLHAUSEN_PUBLIC_URL` decides it; without it, the domain that the browser asked for counts, so passkeys need no setting. Trusting the request is safe here: the device signs for the domain that it sees and only with a passkey made there, and the server knows no key made elsewhere. Browsers allow passkeys with TLS only, so the server accepts only `https`, and `http` for `localhost`.

### Questions live in memory

Each question holds a random challenge, counts once and for five minutes. They are not in the database, because everybody may ask. After a restart the player presses the button again.

## Risks / Trade-offs

- [The game moves to another domain] → Passkeys made for the old one no longer work; the password does, and players add a new one.
- [Somebody who knew the password added a passkey] → The account lists all of them with their dates, and a passkey can be removed without the password.
