# Mühlhausen

A 2D pixel game for the browser with the look of Stardew Valley, set in the village of
Unna-Mühlhausen. Players walk through the village, whose map is built from OpenStreetMap,
or drive cars, tractors, go-karts, a tow truck, bicycles and a skateboard, and see each
other online. They run errands, find things, meet animals and passers-by, and their game is
saved. Walking into the front door of a house leads inside; the rooms are made up.

All sounds and the music are made by the browser from code in `frontend/src/sound/`; there
are no sound files.

| Folder      | What it is                                             |
| ----------- | ------------------------------------------------------ |
| `frontend/` | The game: Phaser, TypeScript and Vite, served by nginx |
| `backend/`  | The server: Java 25 and Spring Boot                    |
| `tools/`    | Scripts that build the [map](tools/map/README.md)      |
| `openspec/` | Plans and specifications                               |

Tasks are in the [issues](https://github.com/marc2016/Muehlhausen/issues), and the way of
working is described in [`AGENTS.md`](AGENTS.md).

## Run the whole game

Needs Docker. Builds both images and serves the game on <http://localhost:8080>:

```bash
docker compose up --build
```

To run it on a server without the source code, see [`deploy/`](deploy/README.md).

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
at `?datum=2027-01-15T13:05`. In the other seasons there are showers and thunderstorms; try
`?wetter=regen`, or `niesel`, `gewitter`, `schnee`, `wolken` and `sonne`.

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
without an account.

Whoever has no figure yet builds one before the map opens: hair, face, clothes, hat and
scarf. The bag has a button to change it. The server keeps it with the account and shows it
to everybody.

| Role      | May also                                                                                  |
| --------- | ----------------------------------------------------------------------------------------- |
| Player    |                                                                                           |
| Moderator | see the list of accounts and block players                                                |
| Admin     | everything in the admin area, leave notes, teleport and see debug information in the game |

The admin area at `/admin/` works without playing: accounts, mails to players, season and
time, notes, settings and a log. In development it is at <http://localhost:5173/admin/>.

To make the first admin, set `MUEHLHAUSEN_ADMIN_CODE` for the backend container to a secret
of at least 12 characters. Then make an account in the game, sign in at `/admin/` and enter
the code.

Mails, for forgotten passwords and for what admins write, need `MUEHLHAUSEN_PUBLIC_URL`,
`MUEHLHAUSEN_MAIL_HOST` and the other `MUEHLHAUSEN_MAIL_` settings, see
[`deploy/README.md`](deploy/README.md#mail). To try them out without a real mail server, run
one that only shows mails, such as Mailpit, and set `MUEHLHAUSEN_MAIL_TLS=false`.

Under "Admin", the debug display shows admins how the game runs on their device: the frame rate, possible
problems in plain words and, under "Alle Werte", what takes the time and in which streets
the game stuttered. "Kopieren" copies all of it as text.

A new package can start as private. To make it public, open it under
<https://github.com/marc2016?tab=packages>, then _Package settings_ and _Change
visibility_.

To release a version, push a tag on `main`:

```bash
git tag v1.2.3 && git push origin v1.2.3
```
