# Run the game on your own server

You need a server with Docker and Compose. In a terminal on it:

```bash
curl -fsSLO https://raw.githubusercontent.com/marc2016/Muehlhausen/main/deploy/install.sh
sh install.sh
```

It asks for the folder, the version, the port and the database password (or generates
one), makes the admin code, writes all of it to `.env` and starts the frontend, the
backend and the database. Run it again to change the settings; passwords, data and other
lines in `.env` are kept.

## Reverse proxy

The game answers on port 8081. Put your reverse proxy with TLS in front of it. It must let
WebSocket connections through; without them the game says "Offline". For nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:8081;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

## Admin

Players make an account and sign in before they play. To become the first admin, open the
game with `#admin` at the end of its address, sign in or make an account, and enter
`MUEHLHAUSEN_ADMIN_CODE` from `.env`. This also helps if no admin knows their password.

Admins leave notes and teleport in the village. Under _Tasche_, _Konto_, _Spieler
verwalten_ they make others moderators or admins, block or delete accounts, set a new
password for somebody who forgot theirs, and stop or allow new accounts. Moderators can
only block players.

The game stores names, hashes of passwords, saved games and the day of the last visit, and
sets a cookie that keeps players signed in. If your server is public, add the legal pages
that your country asks for, such as an imprint and a privacy notice.

## Update, back up, restore

In the installation folder:

```bash
sh update.sh             # a menu: update, switch the version, back up, restore, logs,
                         # automatic updates; Enter updates
sh backup.sh             # writes backups/muehlhausen-<date>-<time>.tar.gz
sh restore.sh <archive>  # puts a backup back, after asking
```

The archive holds the database and `.env` with its secrets, so keep it private. To move to
another server, run `install.sh` there and restore the archive.

## If something does not work

`docker compose ps` shows whether all parts are healthy, and `docker compose logs` what
they say.
