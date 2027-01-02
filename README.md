<p align="center">
  <img src="frontend/public/title/logo.png" alt="Unna Mühlhausen" width="556">
</p>

# Mühlhausen

A 2D pixel game for the browser with the look of Stardew Valley, set in a real village:
Unna-Mühlhausen in Germany. The map is built from OpenStreetMap, so the streets, houses,
fields and the Mühlbach are where they are in reality. You explore the village on foot or
in many vehicles, alone or together with others online. The game itself is in German.

The [website](https://marc2016.github.io/Muehlhausen/) presents it, in German.

![A villager on the path along the Mühlbach in summer](docs/images/muehlbach-summer.webp)

|                                                                                |                                                                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| ![A red car on a street in spring](docs/images/car-spring.webp)                | ![A tractor with a trailer between fields in autumn](docs/images/tractor-autumn.webp) |
| ![A fire engine with blue lights at night](docs/images/fire-engine-night.webp) | ![The village in falling snow](docs/images/village-snow.webp)                         |

<sub>Pictures from the game. Map data ©
[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Geobasis NRW,
EU-DEM, SRTM.</sub>

## What you can do

- **Explore the village.** Walk, sprint and jump, sit down on benches and walk into the
  homes through their front doors. The rooms are made up.
- **Go to the lake.** Swim in it from spring to autumn, and skate on its ice in winter.
- **Go sledging.** When snow lies, take the sled out of your bag and slide down the hills.
  The best slope starts on the Mühlhauser Berg.
- **Drive nearly everything.** Cars, buses, bicycles, skateboards, go-karts, fire engines,
  police cars, ambulances, a tow truck that takes other cars away, lorries
  with semi-trailers, and helicopters.
- **Work in the fields.** Tractors pull trailers, ploughs, seed drills, balers and more,
  and leave their traces on the ground. What you sow grows in real time. Reap it together,
  fill a trailer beside the combine harvester and bring the harvest to a farm.
- **Look after the farm animals.** Feed and milk the cows in the barn and take fresh eggs out of
  the hen house.
- **Grow your own vegetables.** Sow, water and harvest a patch of your own, and sell what you
  have in the farm shop, which also has bread, cheese, fruit and ice cream.
- **Go shopping in Unna.** At the market place there are an ice cream parlour, a bookshop with books
  to read, a florist, a large restaurant and, on Tuesday and Friday mornings, the weekly market.
- **Take the horses along.** Lead them into a horse trailer and out again on another meadow.
- **Load a trailer.** Cars pull open trailers for firewood, pumpkins, a go-kart or bicycles.
- **Push a wheelbarrow.** Load it with firewood or pumpkins and tip it out somewhere else, take
  leaves, snow or dung away, or give a friend a ride.
- **Drive a forklift.** In the industrial estate you lift pallets and containers, carry them around
  and stack them up to three high.
- **Work with the telescopic loader.** Its arm lifts bales and pallets, stacks them and loads them onto
  trailers.
- **Go out in a boat.** Tow a motorboat or a dinghy to the water, launch it and take a friend
  along. In winter the boats stand on land under a cover.
- **Play together.** Players see each other, their vehicles and their work in the fields.
- **Run errands and find things.** Villagers ask for help, and what you find goes into
  your bag. The game is saved with your account.
- **See what there is to do.** A to-do list shows errands and chores that come and go with
  the time, such as clearing snow or reaping corn, and leads you there.
- **Take out your phone.** It holds the map, the tasks, the chat and more. You choose which
  apps and things from your bag get a quick button.
- **Watch the seasons.** Date, daylight and season follow the real time in Germany, with
  snow in winter that keeps tyre tracks and footprints for a while, neighbours who clear
  and grit the pavement, Father Christmas on Christmas Eve and fireworks on New Year's
  Eve. Whoever finds the presents that he has lost may fly his sleigh. Take the snow
  shovel and build a snowman.
- **Meet the neighbours.** Passers-by, cows, horses, dogs and cats, shy deer, and trains
  that run on the railway line.

It runs on computers and phones. On touch screens a joystick and buttons appear.

| Key                      | What it does                                                             |
| ------------------------ | ------------------------------------------------------------------------ |
| Arrow keys or W, A, S, D | walk and drive                                                           |
| Shift, Space             | sprint, jump                                                             |
| Q                        | open or close the bag                                                    |
| P                        | take out the phone or put it away                                        |
| J, N                     | open the to-do list, open the map                                        |
| 1, 2, 3                  | press the quick buttons                                                  |
| E, F, R                  | what can be done here, such as get in, pet an animal or pick flowers     |
| F, G                     | in a vehicle: hitch or unhitch, start or stop the work of a farm machine |
| H, L                     | horn, blue lights                                                        |
| T, Z                     | use what is in hand, pitch the tent                                      |
| G                        | put away what is in hand                                                 |
| K, M                     | take on a job, sound                                                     |
| Enter, Esc               | say yes or open the chat, say no or close                                |
| Mouse wheel, + and -     | zoom                                                                     |

On computers each button shows its key.

In the options of the phone, players on a computer can choose tank controls for vehicles:
then W and S drive forwards and backwards, and A and D steer as seen from the driver.

## Install it on your own server

You need a server with Docker and Compose. In a terminal on it:

```bash
curl -fsSLO https://raw.githubusercontent.com/marc2016/Muehlhausen/main/deploy/install.sh
sh install.sh
```

The script opens a menu. Installing asks a few questions, such as the folder, the version
and the port, and then starts the game with its database. By default it answers on port 8081. Run `sh install.sh` again later to manage the game: update, back up, restore, change
settings, start and stop. The same works without it, in the installation folder:

| Command                   | What it does                                        |
| ------------------------- | --------------------------------------------------- |
| `sh update.sh`            | shows the menu that manages the game; Enter updates |
| `sh backup.sh`            | writes a backup of the database and the settings    |
| `sh restore.sh <archive>` | puts a backup back, after asking                    |

[`deploy/README.md`](deploy/README.md) explains the reverse proxy, the first admin and
mails.

## Try it on your computer

Needs Docker and a copy of this repository. Builds both images and serves the game on
<http://localhost:8080>:

```bash
docker compose up --build
```

## How it is built

| Folder      | What it is                                                      |
| ----------- | --------------------------------------------------------------- |
| `frontend/` | The game: Phaser, TypeScript and Vite, served by nginx          |
| `backend/`  | The server: Java 25 and Spring Boot, with a PostgreSQL database |
| `deploy/`   | Scripts that [install the game on a server](deploy/README.md)   |
| `website/`  | The [website](https://marc2016.github.io/Muehlhausen/)          |
| `tools/`    | Scripts that build the [map](tools/map/README.md)               |
| `openspec/` | Plans and specifications                                        |

All sounds and the music are made by the browser from code in `frontend/src/sound/`; there
are no sound files.

Tasks are in the [issues](https://github.com/marc2016/Muehlhausen/issues), and the way of
working is described in [`AGENTS.md`](AGENTS.md).

## Develop

The backend needs a JDK 25 and a database, and listens on port 8080. The tests empty the
tables of that database:

```bash
docker compose up -d database
cd backend
./mvnw spring-boot:run   # start it
./mvnw verify            # build and test
```

The frontend needs Node.js 24. The development server on <http://localhost:5173> forwards
`/api/` to the backend and reloads on every change:

```bash
cd frontend
npm ci
npm run dev
npm run lint && npm run format:check && npm run typecheck && npm test && npm run build
```

The village follows the date and time in Germany unless an admin set something else under
_Admin_. To see another day in your own game only, add it to the address, such as
`?datum=2027-04-10` or `?datum=2026-12-31T23:59`. In winter it snows now and then, for example
at `?datum=2027-01-15T13:05`. Snow comes and goes in winter; `?schnee=liegt`, `taut` or `keiner`
says what lies on the ground. In the other seasons there are showers and thunderstorms; try
`?wetter=regen`, or `niesel`, `gewitter`, `schnee`, `wolken` and `sonne`.

`npm run test:browser` in `frontend/` builds the game and starts it in a browser with the
screen of a phone, without the backend. It fails when the map does not appear, when an
error is thrown, or when the start or the work per frame takes several times as long as it
should; the limits are in `frontend/e2e/speed.e2e.ts`. It needs Playwright's browser once:
`npx playwright install chromium`. CI runs the same test.

`scripts/smoke-test.sh` builds both images, starts them together and checks them from the
outside. CI runs the same test.

## Docker images

CI publishes two images to the GitHub Container Registry, always together and with the
same tags, for `amd64` and `arm64`:

- `ghcr.io/marc2016/muehlhausen-frontend`
- `ghcr.io/marc2016/muehlhausen-backend`

| Tag                         | Published from           |
| --------------------------- | ------------------------ |
| `edge`, `sha-<commit>`      | every push to `main`     |
| `1.2.3`, `1.2` and `latest` | the version tag `v1.2.3` |
| `1.2.3-rc.1`                | the tag `v1.2.3-rc.1`    |

The title screen shows the version, such as 1.4.2. It goes up with every pull request that
is merged to `main`: the last number with fixes, the middle one with new content, the first
one with very large rebuilds. CI counts it with [`scripts/version.sh`](scripts/version.sh);
`edge` always holds the newest one that was built.

Browsers only talk to the frontend container, on port 8080. It forwards the API to the
address in `MUEHLHAUSEN_BACKEND_URL`, for example `http://backend:8080`.

Players see each other over a WebSocket connection at `/api/play`, so a proxy in front of
the frontend container must let WebSocket connections through. The backend accepts 50
players at once; `MUEHLHAUSEN_MAX_PLAYERS` changes that.

Accounts, saved games and notes are in a PostgreSQL database. The backend finds it with
`MUEHLHAUSEN_DB_HOST`, `MUEHLHAUSEN_DB_NAME`, `MUEHLHAUSEN_DB_USER` and
`MUEHLHAUSEN_DB_PASSWORD`, and creates and updates the tables when it starts. It keeps
10,000 accounts at most; `MUEHLHAUSEN_MAX_ACCOUNTS` changes that.

### Accounts and roles

Players register with a mail address, a nickname and a password and sign in
before they play. A browser that finds no server, such as that of the preview, plays
without an account. In their account players can add passkeys and then sign in without a
password.

Whoever has no figure yet builds one before the map opens: hair, face, clothes, hat and
scarf. The bag has a button to change it. The server keeps it with the account and shows it
to everybody.

Players in the village can write to each other: with Enter or the app
"Chat" on the phone. Its tab "Freunde" is read only by friends: those who have each other in
their contacts. A tap on a name hides that player's messages. Moderators can mute players
there. The server passes messages on and does not store them.

In the options of the phone players can let their own device tell them when a friend comes
into the village or writes, also while the game is closed. This needs HTTPS, and on iPhones
and iPads the game on the home screen. The backend sends these notifications, encrypted for
the one browser, to the push service of its maker (Google, Apple, Mozilla or Microsoft), so
it must be able to reach the internet. There is nothing to set up.

| Role      | May also                                                                                                             |
| --------- | -------------------------------------------------------------------------------------------------------------------- |
| Player    |                                                                                                                      |
| Moderator | see the list of accounts, mute and block players                                                                     |
| Admin     | everything in the admin area, leave notes, teleport, look around the whole map and see debug information in the game |

The admin area at `/admin/` works without playing: accounts, mails to players, season and
time, notes, settings and a log. In development it is at <http://localhost:5173/admin/>.

To make the first admin, set `MUEHLHAUSEN_ADMIN_CODE` for the backend container to a secret
of at least 12 characters. Then make an account in the game, sign in at `/admin/` and enter
the code.

Mails, for forgotten passwords and for what admins write, need `MUEHLHAUSEN_PUBLIC_URL`,
`MUEHLHAUSEN_MAIL_HOST` and the other `MUEHLHAUSEN_MAIL_` settings, see
[`deploy/README.md`](deploy/README.md#mail). To try them out without a real mail server, run
one that only shows mails, such as Mailpit, and set `MUEHLHAUSEN_MAIL_TLS=false`.

Under "Admin", "Umsehen" lets go of the character: drag the map or use the arrow keys to look
at any part of it, and press "Zurück zur Figur" to return.

Under "Admin", the debug display shows admins how the game runs on their device: the frame rate, possible
problems in plain words and, under "Alle Werte", what takes the time and in which streets
the game stuttered. "Kopieren" copies all of it as text.

A new package can start as private. To make it public, open it under
<https://github.com/marc2016?tab=packages>, then _Package settings_ and _Change
visibility_.

To release a version under its own tag, tag a commit of `main` with the version it has:

```bash
version="v$(scripts/version.sh origin/main)"
git tag "$version" origin/main && git push origin "$version"
```
