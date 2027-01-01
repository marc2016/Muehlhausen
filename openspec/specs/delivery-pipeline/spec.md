# delivery-pipeline Specification

## Purpose

Defines how every change to Mühlhausen is verified automatically and how the frontend and backend images are built and published to the GitHub Container Registry.

## Requirements

### Requirement: Checks on every change
Every pull request, every push to the default branch and every version tag SHALL trigger an automated check that builds the frontend and the backend and runs all their tests and static checks. A push to another branch SHALL NOT trigger a check of its own.

#### Scenario: Failing test
- **WHEN** a pull request contains a failing frontend or backend test
- **THEN** the check fails and names the failing step

#### Scenario: Commit in a pull request
- **WHEN** a commit is pushed to a branch with an open pull request
- **THEN** it is checked once, merged with the default branch

### Requirement: Two container images
The frontend and the backend SHALL each be built as a container image of its own.

#### Scenario: Broken image build
- **WHEN** a pull request breaks the build of either image
- **THEN** the check fails

### Requirement: Containers are tested together
The check SHALL start both images together and verify the game from the outside, through the frontend only, before any image is published.

#### Scenario: Working composition
- **WHEN** both containers run
- **THEN** the check confirms that the game page is delivered, that `/api/info` is answered by the backend and that both containers report themselves healthy

#### Scenario: Broken forwarding
- **WHEN** a change breaks the forwarding from the frontend to the backend
- **THEN** the check fails and no image is published

### Requirement: Publishing to the GitHub Container Registry
Both images SHALL be published to `ghcr.io/marc2016/muehlhausen-frontend` and `ghcr.io/marc2016/muehlhausen-backend`, always together and with the same tags, only from the default branch and from version tags, and only after all checks of the same run have passed.

#### Scenario: Push to the default branch
- **WHEN** a commit is pushed to the default branch and all checks pass
- **THEN** both images are published with the tags `edge` and `sha-<short commit SHA>`

#### Scenario: Version tag
- **WHEN** a tag of the form `vX.Y.Z` is pushed and all checks pass
- **THEN** both images are published with the tags `X.Y.Z`, `X.Y` and `latest`

#### Scenario: Pre-release tag
- **WHEN** a tag such as `v1.2.3-rc.1` is pushed and all checks pass
- **THEN** both images are published with the tag `1.2.3-rc.1` only

#### Scenario: Pull request or other branch
- **WHEN** the check runs for a pull request or for a branch that is not the default branch
- **THEN** no image is published

### Requirement: Images run on common servers
Each published image SHALL support `linux/amd64` and `linux/arm64`, run as a non-root user and declare a container health check.

#### Scenario: ARM server
- **WHEN** an operator pulls either image on an `arm64` host
- **THEN** a native `arm64` image is used

#### Scenario: Process user
- **WHEN** a container is started from either image
- **THEN** its process does not run as root

### Requirement: Images can be traced to their source
Each published image SHALL carry labels with the source repository, the commit and the version it was built from.

#### Scenario: Inspect an image
- **WHEN** an operator inspects the labels of either image
- **THEN** they name the repository, the commit and the version, and both images of one version name the same commit

### Requirement: A refused push is tried again
When the registry refuses an image, the pipeline SHALL try to push it again, up to five times in all with growing pauses, before the run fails.

#### Scenario: Registry refuses once
- **WHEN** the registry refuses a push and accepts the next one
- **THEN** the image is published and the run succeeds

#### Scenario: Registry refuses always
- **WHEN** the registry refuses five pushes
- **THEN** the run fails

### Requirement: The game is started in a browser
The check SHALL start the built game in a browser with the screen of a phone and without the backend, and SHALL fail when the map does not appear or an error is thrown. No image SHALL be published after such a failure.

#### Scenario: Start without a server
- **WHEN** the title is tapped and no server answers
- **THEN** the map appears and no error is thrown

#### Scenario: Forbidden connection
- **WHEN** the browser throws an error because the page may not open a connection
- **THEN** the map appears all the same

#### Scenario: Turn the phone
- **WHEN** the screen is turned to landscape and back
- **THEN** the controller stays in view and keeps its size

### Requirement: A much slower game is noticed
The check of a pull request SHALL fail when the time from the tap to the map, or the game's own work per frame while standing, walking or at the furthest zoom, exceeds a limit. The limits SHALL leave room for the differences between machines, and a single slow measurement SHALL NOT fail the check. What is drawn once when it comes into view SHALL be shown separately and SHALL NOT count as work per frame. After a push to the default branch or of a version tag, exceeding a limit SHALL only leave a warning and SHALL NOT keep the images from being published.

#### Scenario: Start four times slower
- **WHEN** a pull request makes the start take four times as long
- **THEN** the check fails and names the measurement and its limit

#### Scenario: Busy machine
- **WHEN** a measurement exceeds its limit once and stays below it when it is repeated
- **THEN** the check passes

#### Scenario: Slow machine after a merge
- **WHEN** a measurement on the default branch exceeds its limit
- **THEN** the check leaves a warning with the measurement and its limit, and the images are published

#### Scenario: Zoom out
- **WHEN** the map has been zoomed out all the way
- **THEN** the work per frame is measured after what came into view has been drawn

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
