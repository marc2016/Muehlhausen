# Run the game on your own server

You need a server with Docker and Compose. In a terminal on it:

```bash
curl -fsSLO https://raw.githubusercontent.com/marc2016/Muehlhausen/main/deploy/install.sh
sh install.sh
```

It opens a menu: install the game, install it with the data of a backup, or manage an
installation that is in this folder or a subfolder. The setup asks for the folder, the
version, the port and the database password (or generates one), makes the admin code, writes
all of it to `.env` and starts the frontend, the backend and the database.

Run `sh install.sh` again whenever you want to do something with the game. It finds the
installation and opens its menu:

```
  1) Update now
  2) Switch to another version
  3) Back up now
  4) Restore a backup
  5) Show the status
  6) Show the logs
  7) Switch automatic updates on (now: off)
  8) Change settings (port, players, mail ...)
  9) Start or restart
 10) Stop
  0) Quit
```

`sh install.sh --setup` skips the menu and asks the questions of the setup, also in an
existing installation; passwords, data and other lines in `.env` are kept.

## Reverse proxy

The game answers on port 8081. Put your reverse proxy with TLS in front of it. It must let
WebSocket connections through; without them the game runs, but everybody plays alone, and a
message in the game says so. In Nginx Proxy Manager, switch on _Websockets Support_ for the
host. For nginx:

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

The admin area is at `/admin/` behind the address of the game, such as
`https://spiel.example.com/admin/`. It needs no game running and works on a phone.

Players make an account and sign in before they play. To become the first admin, make an
account in the game, sign in at `/admin/` and enter `MUEHLHAUSEN_ADMIN_CODE` from `.env`.
This also helps if no admin knows their password. In the game, the app "Konto" on
the phone has a field for the code, too.

In the admin area, admins see who plays, make others moderators or admins, rename, block or
delete accounts, help with forgotten passwords, write mails to players, give them Taler, set the season and
the time, read the notes from the game, set up the mail server, and stop or allow new accounts. A log shows who
changed what (kept for 180 days), and when players signed in, changed their account or were
in the village and for how long (kept for 30 days). Charts show how many players came, when and how long they
played and what they drove; for these, the server keeps sums without names for 400 days. Moderators see the players and can only mute and block them.

Players can write to each other in the game, to all or only to friends. Moderators and admins mute somebody for an
hour, a day or 30 days, by a tap on the name in the chat or in the admin area; there they
also end it early. Messages are not stored, so nobody can read them later.

## Passkeys

Players can add passkeys to their account and then sign in with a finger, their face or the
PIN of their device. This needs no setting, only TLS. Passkeys belong to the domain of the
game: after a move to another domain players sign in with their password and add new ones.
If the game has several addresses, `MUEHLHAUSEN_PUBLIC_URL` says at which one they work.

## Mail

The game runs without mails, but players then cannot confirm their address. With them, they
can set a new password when they forgot theirs, and admins can write to players. You need a mailbox whose
provider lets programs send through it (SMTP); its help pages name the server and the port,
and some providers want a password made only for this. Enter it all in the admin area under
_Einstellungen_; it counts at once.

Instead, you can choose _Change settings_ in the menu, or put them into `.env` yourself and
run `docker compose up -d`. What was saved in the admin area counts instead of all of these,
until you remove it there:

```bash
MUEHLHAUSEN_PUBLIC_URL=https://spiel.example.com
MUEHLHAUSEN_MAIL_HOST=smtp.example.com
MUEHLHAUSEN_MAIL_PORT=587
MUEHLHAUSEN_MAIL_USER=spiel@example.com
MUEHLHAUSEN_MAIL_PASSWORD='the password'
```

Under _Einstellungen_ the admin area also sends a test mail and shows what the mail server
answered. The password of a mailbox saved there lies readable in the database and in backups,
as it does in `.env`, but the admin area never shows it. If mails end up as spam, the domain of the sender needs the SPF and DKIM records
that the provider describes.

The game stores nicknames, mail addresses, hashes of passwords, the public halves of passkeys, saved games and the day of
the last visit, and sets a cookie that keeps players signed in. If your server is public,
add the legal pages that your country asks for, such as an imprint and a privacy notice.

## Update, back up, restore

All of it is in the menu. Without it, in the installation folder:

```bash
sh update.sh             # the same menu; Enter updates
sh update.sh --update    # updates without the menu
sh backup.sh             # writes backups/muehlhausen-<date>-<time>.tar.gz
sh restore.sh <archive>  # puts a backup back, after asking
```

The archive holds the database and `.env` with its secrets, so keep it private. To move to
another server, copy it there, run `install.sh` and choose to install with a backup.

## If something does not work

`docker compose ps` shows whether all parts are healthy, and `docker compose logs` what
they say.
