# Design

## Context

Wrong passwords were counted for each account only. The server stands behind one or two proxies, so it cannot rely on the address of a client.

## Goals / Non-Goals

**Goals:** limits that a player does not feel because of others; several devices for each player; no new setting and no migration.

**Non-Goals:** limits for each network address; a limit for registrations for each person.

## Decisions

### Browsers that know an account

Whoever signs in gets a second cookie. It is a signature of the account's number with the stored hash of its password as the key, so the server needs to store nothing, and a new password makes it worthless. It signs nobody in; it only leads to a count of its own. All known browsers of an account share this count, so that more cookies do not mean more attempts. Browsers that are signed in already get the cookie with their next visit.

Counting by network address was rejected, because that address comes from a header that depends on the proxies in front.

### A place for whoever comes back

When five connections of an account are open, one that has not answered for 25 seconds makes room, because a phone that changes its network leaves such connections behind. The server asks every 20 seconds. If all answer, the new one is closed with the code 4002. Closing the oldest instead was rejected, because games reconnect on their own and would take turns in sending each other away.

## Risks / Trade-offs

- [On a new device a player may still have to wait 15 minutes] → Known browsers, a passkey and the link for a new password go on working.
- [Several accounts together can still fill the village] → Admins can block them or stop registrations.
