# Tasks

## 1. Backend

- [x] 1.1 Accept WebSocket connections at `/api/play`, greet each player with an id and send all positions when they change; verify with a test that two clients see each other come, move and leave
- [x] 1.2 Limit the players and close connections with invalid messages or without an answer; verify with tests

## 2. Frontend

- [x] 2.1 Add the connection with sending at most ten times a second and reconnecting; verify with tests
- [x] 2.2 Move other players evenly between their positions and give them clothes; verify with tests
- [x] 2.3 Show the others on the map and the number of players online; verify with two browsers

## 3. Delivery

- [x] 3.1 Forward WebSocket connections in nginx and in the development server; verify with the smoke test
- [x] 3.2 Describe the limit of players and the WebSocket in `README.md`
