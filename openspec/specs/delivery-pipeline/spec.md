# delivery-pipeline Specification

## Purpose

Defines how every change to Mühlhausen is verified automatically and how the frontend and backend images are built and published to the GitHub Container Registry.

## Requirements

### Requirement: Checks on every change
Every push and every pull request SHALL trigger an automated check that builds the frontend and the backend and runs all their tests and static checks.

#### Scenario: Failing test
- **WHEN** a push contains a failing frontend or backend test
- **THEN** the check fails and names the failing step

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

### Requirement: Published images run on a server
The repository SHALL hold a configuration that runs the published images on a server without the source code, optionally with HTTPS, and SHALL keep saved games and notes when the images are updated.

#### Scenario: Start with a domain
- **WHEN** the owner sets a domain that points to the server and starts the configuration with HTTPS
- **THEN** the game opens at that domain over HTTPS, and players see each other

#### Scenario: Update
- **WHEN** the owner pulls newer images and starts again
- **THEN** the new version runs and all saved games are still there
