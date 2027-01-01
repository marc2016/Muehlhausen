# push-notifications Specification

## Purpose

Defines what players hear of on their own devices while the game is closed.

## Requirements

### Requirement: Players let their device tell them

In the options of the phone players with an account SHALL be able to switch on notifications for the browser they use, and to choose between friends who come and friends who write. Where the browser cannot do it, the options SHALL say why, and on iPhones and iPads how it works from the home screen. Signing out SHALL end the notifications.

#### Scenario: Switch it on
- **WHEN** a player switches it on and the device allows it
- **THEN** it tells them from then on, also while the game is closed

#### Scenario: Safari on an iPhone
- **WHEN** a player opens the options in Safari on an iPhone
- **THEN** they say that the game has to be on the home screen first

#### Scenario: Signed out
- **WHEN** a player signs out and a friend comes
- **THEN** the device stays silent

### Requirement: The server tells of friends

When somebody comes into the village or writes to their friends, the server SHALL notify the devices of those who are friends both ways, are not in the village themselves and have chosen it. Whoever was away for less than ten minutes SHALL NOT count as coming. Tapping a notification SHALL open the game.

#### Scenario: A friend comes
- **WHEN** Anna comes into the village and the game of her friend Ben is closed
- **THEN** his phone says that Anna has come

#### Scenario: Only one has added the other
- **WHEN** Ben has Anna in his contacts but she does not have him
- **THEN** his phone stays silent

### Requirement: Notifications are protected

The server SHALL encrypt each notification so that only the browser can read it, and SHALL send only to the push services of the browsers. It SHALL forget devices that no longer exist.

#### Scenario: A strange address
- **WHEN** somebody gives the server an address that is no known push service
- **THEN** it refuses and sends nothing there
