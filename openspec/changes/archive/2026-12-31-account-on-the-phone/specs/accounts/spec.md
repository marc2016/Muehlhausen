## MODIFIED Requirements

### Requirement: The first admin

Whoever is signed in and enters the server's admin code SHALL become an admin. The account menu SHALL offer the field for the code to whoever is no admin, and `#admin` at the end of the address SHALL open it.

#### Scenario: Right code

- **WHEN** a player opens "Konto" on the phone and enters the code
- **THEN** they are an admin from then on, on every device

#### Scenario: Wrong or missing code

- **WHEN** the code is wrong, or the server has none
- **THEN** the server refuses, and after ten wrong codes of an account it accepts none from this account for 15 minutes
