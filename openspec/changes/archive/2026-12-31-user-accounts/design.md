# Design

## Context

The backend is a small Spring Boot application without Spring Security. Browsers reach it through the frontend container and usually another proxy with TLS. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** as little data about players as possible, nothing to configure for an update, a preview that needs no server.

**Non-Goals:** mail, sign-in with other services, names above the players, chat.

## Decisions

### Sessions in the database, not Spring Security

A session is a random text in a cookie, and its hash is in the database, so it survives a restart and an admin can end it. Each request reads the role again, so a change counts at once. Spring Security would bring filters and defaults for a few endpoints that need one check each.

### Cookie rules instead of tokens in forms

The cookie is `HttpOnly` and `SameSite=Strict`, and what changes something is either JSON or uses a method that other sites cannot send. So no other page can act for a player. The cookie is `Secure` when the proxy says that the browser uses TLS.

### Passwords

BCrypt from `spring-security-crypto`, which ignores what comes after 72 bytes; longer passwords are refused. Only a few are hashed at the same time, so that signing in cannot take the whole machine.

### Limits count accounts, not addresses

After ten wrong passwords an account accepts none for a quarter of an hour. Behind two proxies the address of a player is not reliable, and counting it would mean storing it.

### The admin code stays

It makes the first admin, gets an admin back in who forgot their password, and lets scripts read notes. Installations have it already.

### Taking over games

A browser keeps one game for each account and one for playing without. A new account without a game on the server takes over the latter, once, so that a second person at the same computer does not get it too.

## Risks / Trade-offs

- [Somebody locks another player out by guessing wrong passwords] → Only for signing in; whoever is signed in stays so.
- [Old saved games stay in the database] → They hold no names and are small. A later change can delete them.
- [An imprint and a privacy notice are up to whoever runs the server] → The instructions say so, and the form lists what is stored.
