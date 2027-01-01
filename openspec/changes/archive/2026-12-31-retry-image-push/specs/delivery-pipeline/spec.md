# Spec Delta

## ADDED Requirements

### Requirement: A refused push is tried again

When the registry refuses an image, the pipeline SHALL try to push it again, up to five times in all with growing pauses, before the run fails.

#### Scenario: Registry refuses once

- **WHEN** the registry refuses a push and accepts the next one
- **THEN** the image is published and the run succeeds

#### Scenario: Registry refuses always

- **WHEN** the registry refuses five pushes
- **THEN** the run fails
