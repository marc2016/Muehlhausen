# Design

## Context

Two controllers read and write whole files. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** the same behaviour on a database; changes of the tables without manual steps.

**Non-Goals:** accounts (#43); replacing the codes.

## Decisions

### Plain SQL instead of JPA

There are two tables and six statements. `JdbcClient` runs them as they are; an object mapper would add more than it saves. Accounts can bring one if they need it.

### Flyway for the tables

Accounts will change the tables of a database that is in use. Numbered scripts do that in a fixed order and keep a record. Creating the tables with a script at every start could not change them later.

### The game stays one JSON value

The server never looks inside, so there is nothing to split into columns. The type is `json` and not `jsonb`, because only the text is needed and it comes back as it was sent.

### Tests use a real database

They run against PostgreSQL, in CI as a service. An in-memory database would accept other SQL than the real one.

## Risks / Trade-offs

- [Without the database the backend does not start] → Compose waits until it is healthy; the game stays playable offline.
- [A new major version of PostgreSQL cannot read the old data] → The image is fixed to version 18, and the guide has the commands for a backup.
