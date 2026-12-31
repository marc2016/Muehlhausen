# Run the game on your own server

You need a server with Docker and Compose, and a domain such as `spiel.example.org` whose
DNS record points to it.

## Start

```bash
mkdir muehlhausen && cd muehlhausen
curl -fO https://raw.githubusercontent.com/marc2016/Muehlhausen/main/deploy/compose.yaml
curl -f -o .env https://raw.githubusercontent.com/marc2016/Muehlhausen/main/deploy/.env.example
nano .env                 # set the domain, a database password and the admin code
docker compose up -d
```

Then open `https://` and your domain. The first start takes a moment longer, because Caddy
gets the certificate; the ports 80 and 443 must be reachable from the internet for that.
The game shows "1 online" at the top left when everything works.

## With a web server that is already there

If the ports 80 and 443 are taken, set `COMPOSE_PROFILES=` in `.env`. The game then listens
on `127.0.0.1:8080` only, and your web server forwards to it. It must let WebSocket
connections through; without them the game says "Offline". For nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

If it runs in a container itself, `127.0.0.1` is not the server for it: put it into the
network `muehlhausen_default` and forward to `http://frontend:8080`.

## Admin

With `MUEHLHAUSEN_ADMIN_CODE` set, open the game once with `#admin` at the end of its
address and enter the code. You can then leave notes in the village.

## Update

```bash
docker compose pull && docker compose up -d
```

## Back up

Saved games and notes are in the database. This writes them to a file:

```bash
docker compose exec -T database pg_dump --username muehlhausen --clean --if-exists \
  | gzip > muehlhausen.sql.gz
```

And this brings them back:

```bash
gunzip -c muehlhausen.sql.gz \
  | docker compose exec -T database psql --username muehlhausen --quiet
```

`docker compose down` keeps the data; `docker compose down --volumes` deletes it.

## If something does not work

`docker compose ps` shows whether all parts are healthy, and `docker compose logs` what
they say.
