## ADDED Requirements

### Requirement: The version counts up

Every pull request merged to the default branch SHALL raise the version, starting at 1.0.0, by the step that its proposal names: the last number for `patch`, the middle one for `minor` and the first for `major`, with the numbers after it going back to 0. A pull request without a step SHALL count as `patch`, and of several steps the largest SHALL count. The version SHALL follow from the history alone, so that no pull request has to change a number.

#### Scenario: Fix

- **WHEN** a pull request whose proposal says `Version: patch` is merged after 1.4.2
- **THEN** the version is 1.4.3

#### Scenario: New content

- **WHEN** a pull request whose proposal says `Version: minor` is merged after 1.4.2
- **THEN** the version is 1.5.0

#### Scenario: Several at once

- **WHEN** two pull requests are merged right after each other
- **THEN** neither has a conflict because of the version, and each raises it by its own step

### Requirement: Builds show their version

Both images built from the default branch SHALL carry its version, and the game SHALL show it on the title screen.

#### Scenario: Which state runs

- **WHEN** a player opens the game from an `edge` image
- **THEN** the title screen shows the version of the commit it was built from

### Requirement: Proposals name their step

The check of a pull request SHALL fail when a change that it adds does not name its step of the version, and SHALL NOT look at changes that other pull requests have merged meanwhile.

#### Scenario: Step forgotten

- **WHEN** a pull request archives a change without a `Version:` line
- **THEN** the check fails and says which line is missing

#### Scenario: Another merge meanwhile

- **WHEN** another pull request with an archived change is merged after this one was opened
- **THEN** the check does not count that change as part of this pull request
