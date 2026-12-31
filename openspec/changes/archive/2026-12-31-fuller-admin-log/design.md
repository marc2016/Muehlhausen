# Design

## Context

The table `admin_log` holds an actor, an action, a target and a detail, and takes names from the accounts. The page turns each entry into a German sentence.

## Decisions

### One table with an area

Each entry gets an area: `admin`, `account`, `village` or `server`. It decides how long the entry is kept and is what the page filters by. All entries from before are `admin`. A second table would need merging for the page.

### One entry for each visit

Phones often lose the connection, so an entry for each one would fill the log. The server looks every 20 seconds who is there and writes one entry when somebody comes. The minutes are updated in it while the visit lasts, so a restart loses none. Whoever is back within five minutes is still on the same visit. Whoever stays less than 20 seconds may be missed.

### Wrong passwords count once

One entry is written when the limit for guessing is reached, not for each typing mistake. It has no actor, because nobody knows who typed.

### Players' entries go with the account

Entries of admins stay without the name after an account is deleted. Those of players would say nothing without it, so they are deleted.

## Risks

- A log of visits is personal data. It is short-lived, only for admins, and named in `deploy/README.md`.
