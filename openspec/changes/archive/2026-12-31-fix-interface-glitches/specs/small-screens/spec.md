# Spec Delta

## ADDED Requirements

### Requirement: Displays and windows are never cut off or mixed up

Every window SHALL be reachable completely, if need be by scrolling, and names SHALL stay inside their buttons. While a villager asks something, messages and notices SHALL wait behind the question. On small screens a notice SHALL also wait for messages and help.

#### Scenario: Build a figure on a very small phone

- **WHEN** a player opens the avatar builder on an upright screen of 320 x 454 pixels
- **THEN** all tabs, choices and buttons are inside the window

#### Scenario: Question during a message

- **WHEN** a villager asks for help while a message is shown
- **THEN** only the question is shown until the player answers
