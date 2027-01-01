## ADDED Requirements

### Requirement: Read on a bench

Whoever sits on a bench for ten seconds SHALL take out a book and read it, with pages that turn. The player SHALL be able to take it out at once and to put it away with a button. A book that was put away SHALL stay away until the player sits down again. Other players SHALL see the reader.

#### Scenario: Just sit there

- **WHEN** the player sits on a bench and does nothing for ten seconds
- **THEN** the character takes out a book and reads

#### Scenario: Put the book away

- **WHEN** the player presses "Weglegen"
- **THEN** the character only sits there

### Requirement: Nod off on a bench

Whoever reads or sits on a bench for a while SHALL nod off for some seconds, with closed eyes and a sunken head, and then wake up by themselves. Getting up and the button for the book SHALL wake them at once. Other players SHALL see the sleeper.

#### Scenario: Nod off over a book

- **WHEN** the character has read for 45 seconds
- **THEN** it sleeps for twelve seconds with the book on its lap and then reads on
