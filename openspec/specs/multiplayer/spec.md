# multiplayer Specification

## Purpose

Defines how players are connected with each other and what they see of each other on the map.

## Requirements

### Requirement: Players see each other
While the map is open and the server is reachable, the game SHALL show every other connected player at their position and facing the same way, and SHALL show them moving smoothly.

#### Scenario: Another player walks
- **WHEN** two players are on the map and one of them walks
- **THEN** the other sees that figure walk to the same place in less than a second

#### Scenario: A player joins
- **WHEN** a player opens the map while others are there
- **THEN** the player sees the others where they stand, and they see the new player

#### Scenario: A player leaves
- **WHEN** a player closes the game
- **THEN** their figure disappears for the others

### Requirement: Players can be told apart
All players SHALL see the same clothes on the same other player: those of the avatar that this player built. Whoever has none SHALL get clothes from the game that differ from the usual own figure.

#### Scenario: Three players meet
- **WHEN** two players look at a third
- **THEN** both see the third in the same clothes

#### Scenario: A player with an avatar
- **WHEN** a player with an avatar joins
- **THEN** the others see that avatar, on foot and as the driver of a vehicle

### Requirement: The game says who is online
The game SHALL show the number of players online, the player included, or that it is offline.

#### Scenario: Second player joins
- **WHEN** a second player opens the map
- **THEN** both see that two players are online

### Requirement: Playing without a server
The game SHALL stay playable when the server is not reachable or the browser forbids the connection. When the server was only not reachable, the game SHALL reconnect on its own.

#### Scenario: Server restarts
- **WHEN** the server stops while a player walks and starts again later
- **THEN** the player can walk on the whole time, the others disappear, and they come back after the restart without reloading

#### Scenario: Forbidden connection
- **WHEN** the browser does not let the page open a connection
- **THEN** the map appears, the display says that the game is offline, and the player can walk

### Requirement: The server protects itself
The server SHALL limit the number of players and of the connections of one account, SHALL let an account play on five devices at once, SHALL close connections that send invalid messages, far more than a game sends or no longer answer, and SHALL NOT let one slow connection delay the others.

#### Scenario: Server is full
- **WHEN** a player connects while the highest number of players is reached
- **THEN** the server closes this connection, and the game goes on offline

#### Scenario: Reason of a close
- **WHEN** the server closes a connection while another message to it is on its way
- **THEN** the game learns why it was closed

#### Scenario: Invalid message
- **WHEN** a client sends something that is not a valid message
- **THEN** the server closes that connection and the other players notice nothing

#### Scenario: Many devices
- **WHEN** an account opens a sixth connection while five others answer
- **THEN** the server closes the new one with the code 4002

#### Scenario: Lost connection
- **WHEN** an account opens a sixth connection and one of the others has not answered the last ping
- **THEN** that one makes room for the new one

### Requirement: Players see the vehicles of others
The game SHALL show another player who drives in the vehicle they took, with its direction and its trailer, and with that player's clothes where the driver can be seen. While somebody else drives a vehicle, a player SHALL NOT be able to drive it.

#### Scenario: Another player drives a tractor
- **WHEN** a player gets into a tractor with a trailer and drives away
- **THEN** the others see this tractor and its trailer drive the same way, and it is no longer at its first place

#### Scenario: Another player gets out
- **WHEN** the driver gets out or leaves the game
- **THEN** the vehicle stays where it stopped, and others can get in

#### Scenario: Both take the same vehicle
- **WHEN** two players get into the same vehicle at the same moment
- **THEN** both can drive on, and each sees the other on foot

### Requirement: Only players with an account get in
The server SHALL accept a connection to the shared map only from whoever is signed in, and SHALL close it when the account is blocked, deleted or gets a new password. After a player has changed the password, the browser in which they did so SHALL stay.

#### Scenario: Not signed in
- **WHEN** a connection is opened without a valid session
- **THEN** the server refuses it with 401

#### Scenario: Sent away
- **WHEN** an account is blocked while its player is on the map
- **THEN** the player is back at the title, and the others no longer see them

### Requirement: Players see cars on the tow trucks of others
The game SHALL show a car that another player loads, carries or puts down with a tow truck where it is for that player. If that player leaves the game meanwhile, the car SHALL end up either on the truck or on the ground.

#### Scenario: Another player loads a car
- **WHEN** another player pulls a car onto a tow truck and drives away
- **THEN** the car goes up and away for everybody

### Requirement: Players see the devices of others
The game SHALL show which device another player on foot holds, and the light, kite, line or sparks of it.

#### Scenario: Another player flies a kite
- **WHEN** a player lets the kite fly
- **THEN** the others see it on its line above that player

### Requirement: The game notices why it is alone
The game SHALL treat a connection as lost when nothing arrives for longer than two time messages of the server. It SHALL tell the player in words when the village is full, when they have to sign in again, and when the server answers but the connection to the other players fails repeatedly.

#### Scenario: Silent connection
- **WHEN** nothing arrives for 45 seconds although the connection was not closed
- **THEN** the display says "Offline", the other players disappear, and the game connects anew

#### Scenario: Village is full
- **WHEN** the server turns a player away because all places are taken
- **THEN** a message says so, the game goes on alone, and the player joins as soon as there is room

#### Scenario: No longer signed in
- **WHEN** the server refuses the connection because the player is no longer signed in
- **THEN** the sign-in appears and says why, and the game does not go on trying

#### Scenario: Proxy without WebSockets
- **WHEN** the server answers, but the connection to the other players fails twice in a row
- **THEN** a message says on every screen size that the player is alone and what the operator can check, and it disappears once the connection succeeds

#### Scenario: Server is away
- **WHEN** neither the connection nor the server answers
- **THEN** no such message appears, and the game goes on trying

### Requirement: Players see what others push
All players on the map SHALL see a vehicle that somebody pushes aside at its new place. This does not hold for cars of villagers, which are different in each game.

#### Scenario: Another player pushes a parked car
- **WHEN** a player pushes a parked car down the street
- **THEN** the others see it slide and stand where it was left

### Requirement: Players have their names above them
On the map the game SHALL show the nickname of every player in view above their figure or vehicle, the own one included. The names SHALL keep their size at every zoom, SHALL NOT be covered by night or weather, and SHALL NOT cover each other. The server SHALL NOT tell players the mail address of others.

#### Scenario: Another player walks by
- **WHEN** a player sees another one on the map
- **THEN** the nickname of the other is above that figure and moves with it

#### Scenario: Another player drives
- **WHEN** the other gets into a vehicle
- **THEN** the name is above the vehicle

#### Scenario: Two players in one place
- **WHEN** two players stand in the same place
- **THEN** both names can be read, one above the other

#### Scenario: An admin changes a name
- **WHEN** an admin gives a player who is in the village another name
- **THEN** everybody sees the new name without reloading

#### Scenario: Playing without an account
- **WHEN** the game runs without a server
- **THEN** there is no name above the figure

### Requirement: Two players ride in one vehicle
The game SHALL let a player on foot get in beside another player who drives, by the same key and button as for getting in, when the vehicle stands or rolls slowly, has a second seat and that seat is free. Whoever rides along SHALL move with the vehicle and SHALL NOT be able to steer it. All players SHALL see both people in the vehicle, each in their own clothes.

#### Scenario: Ride along
- **WHEN** a player stands beside a car in which another player sits, and presses E or the button "Mitfahren"
- **THEN** both sit in the car, and when the driver drives away, the other comes along

#### Scenario: Only one seat
- **WHEN** another player sits on a bicycle or in a go-kart
- **THEN** nobody can get in with them

#### Scenario: Seat is taken
- **WHEN** a third player stands beside a car with two players
- **THEN** they are not offered to get in

### Requirement: Whoever rides along gets out again
Whoever rides along SHALL be able to get out as soon as the vehicle is slow, and after three seconds at the latest even if it is not, but never in the air. They SHALL get out as well when the driver gets out, leaves the game or is no longer connected, and SHALL never end up inside an obstacle.

#### Scenario: Driver gets out
- **WHEN** the driver gets out
- **THEN** the other player stands beside the vehicle too, and can now drive it

#### Scenario: Driver leaves the game
- **WHEN** the driver closes the game or the connection is lost
- **THEN** the other player stands beside the vehicle and can walk on

#### Scenario: Driver does not stop
- **WHEN** a player wants to get out and the driver drives on
- **THEN** the player stands beside the road three seconds later

### Requirement: Players see the horses of others
The game SHALL show the horse that another player leads, and the horses in a trailer that another player loaded, unloaded or pulls. The server SHALL pass this on and close connections that send more horses than fit into a trailer.

#### Scenario: Another player loads a horse
- **WHEN** another player leads a horse into a trailer and drives away with it
- **THEN** the player sees the horse walk behind them and then stand in the trailer, and it is missing from the pasture

### Requirement: Together in the brewery

Players who are in the brewery at the same time SHALL see each other there, also while they brew. On the map a player who is in the brewery SHALL not be shown.

#### Scenario: Meet in the brewery
- **WHEN** two players are in the brewery
- **THEN** each sees the other walk around

### Requirement: Players see the loads of others
The game SHALL show what other players have put into open trailers, and the vehicles that they loaded onto the ramp trailer. Only who loaded things SHALL be able to take them out. The server SHALL pass this on and close connections that send more than fits.

#### Scenario: Another player loads a trailer
- **WHEN** another player puts pumpkins into a trailer
- **THEN** the player sees pumpkins in it but does not find them in the panel for loading

### Requirement: Players see the boats of others
The game SHALL show the boats that other players steer, with those who ride along, and the boats that they launch or pull up.

#### Scenario: Another player launches a boat
- **WHEN** another player launches a boat and goes out on the lake
- **THEN** the player sees the boat leave the trailer and move over the water

### Requirement: Players share the footballs

All players SHALL see the same balls in the same places and SHALL be able to kick each of them. Whoever joins later SHALL see where the balls are. The server SHALL leave out kicks far from the player and kicks that come too often, and SHALL let nobody pick up the ball of another player.

#### Scenario: Pass

- **WHEN** a player shoots a ball towards another player
- **THEN** the other sees it coming and can shoot it back

#### Scenario: Join later

- **WHEN** somebody joins after a ball was kicked away
- **THEN** they see it where it lies now

### Requirement: What happens far away is told less often
The server SHALL tell a player at once, within a tenth of a second, when another player comes, leaves, or changes within 500 metres of them. Changes of players further away SHALL reach them within about a second.

#### Scenario: Two players at opposite ends of the village
- **WHEN** one of them walks
- **THEN** the other gets the new place about once a second

#### Scenario: Two players next to each other
- **WHEN** one of them walks
- **THEN** the other gets every step as before

### Requirement: Name tags are reused
The name above a player SHALL be kept while the player is out of view, and the width of a name SHALL be measured only once, so that a player who comes into view costs no layout of the page.

#### Scenario: A friend at the edge of the view
- **WHEN** another player leaves the view and comes back
- **THEN** the name is shown again without a new tag and without measuring it

### Requirement: Players throw snowballs at each other

Players nearby SHALL see the snowballs that others throw. Whoever is hit SHALL read who hit them. The server SHALL leave out throws far from the player and throws that come too often.

#### Scenario: Hit a player

- **WHEN** a player throws a snowball at another player who stands still
- **THEN** the other sees it coming, snow sticks to their figure, and their game names the thrower
