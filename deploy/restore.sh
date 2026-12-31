#!/bin/sh
#
# Puts a backup made by backup.sh back: replaces the database with the one in
# the archive, then starts Mühlhausen again. Run it in the folder that holds
# compose.yaml and .env, also on a new server after install.sh; the script itself may lie elsewhere:
#
#   sh restore.sh backups/muehlhausen-20261212-030000.tar.gz
#   sh restore.sh --yes <archive>   ask nothing, e.g. from another script
#
# Everything saved since the backup is lost, so it asks first. .env is
# not changed: the one from the backup can be shown with  tar -xzOf <archive> .env
# A backup goes back into the same or a newer version of Mühlhausen.

set -eu

source_url="${MUEHLHAUSEN_SOURCE:-https://raw.githubusercontent.com/marc2016/Muehlhausen/main/deploy}"

confirmed=no
archive=""
for argument in "$@"; do
  case "$argument" in
    -y | --yes) confirmed=yes ;;
    -h | --help)
      if [ -f "$0" ]; then
        sed -n '3,/^$/p' "$0" | sed -e '/^$/d' -e 's/^# \{0,1\}//'
      else
        echo "See $source_url/restore.sh"
      fi
      exit 0
      ;;
    -*)
      echo "Unknown option: $argument" >&2
      exit 1
      ;;
    *)
      if [ -n "$archive" ]; then
        echo "Name one backup only." >&2
        exit 1
      fi
      archive="$argument"
      ;;
  esac
done
if [ -z "$archive" ]; then
  echo "Name the backup to restore, e.g.  sh restore.sh backups/muehlhausen-20261212-030000.tar.gz" >&2
  exit 1
fi
if [ ! -f "$archive" ]; then
  echo "$archive was not found. Nothing was changed." >&2
  exit 1
fi
archive="$(cd "$(dirname "$archive")" && pwd)/$(basename "$archive")"

# The folder: the current one if it holds an installation, else the one the
# script lies in.
if [ ! -f compose.yaml ] || [ ! -f .env ]; then
  script_folder=""
  case "$0" in
    */*) [ -f "$0" ] && script_folder="$(cd "$(dirname "$0")" && pwd)" ;;
  esac
  if [ -n "$script_folder" ] && [ -f "$script_folder/compose.yaml" ] && [ -f "$script_folder/.env" ]; then
    cd "$script_folder"
  else
    echo "compose.yaml and .env were not found in $(pwd)${script_folder:+ nor in $script_folder}." >&2
    echo "Run this script in the folder Mühlhausen was installed into. Nothing was changed." >&2
    exit 1
  fi
fi
if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
  echo "Docker with the Compose plugin was not found." >&2
  exit 1
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
trap 'exit 130' INT TERM

# --- The archive --------------------------------------------------------------

if ! tar -xzf "$archive" -C "$work" 2>/dev/null \
  || [ ! -f "$work/backup-info" ] || [ ! -s "$work/database.sql" ]; then
  echo "$archive is not a backup made by backup.sh. Nothing was changed." >&2
  exit 1
fi

# info <name>: a value from the description of the backup.
info() {
  sed -n "s/^$1=//p" "$work/backup-info" | head -n 1
}

echo "Backup $archive"
echo "  made:     $(info date)"
echo "  version:  $(info version)"
echo "Installation: $(pwd), version $(sed -n 's/^MUEHLHAUSEN_VERSION=//p' .env | head -n 1)"
echo

# --- Asking -------------------------------------------------------------------

if [ "$confirmed" = no ]; then
  input=""
  if [ -t 0 ]; then
    input=/dev/stdin
  elif (: </dev/tty) 2>/dev/null; then
    input=/dev/tty
  fi
  if [ -z "$input" ]; then
    echo "Without a terminal, run it with --yes to restore. Nothing was changed." >&2
    exit 1
  fi
  echo "This replaces the saved games and notes of this installation with those of the"
  echo "backup. What was changed since the backup is lost."
  printf 'Replace the data of this installation with the backup? (y/n) [n]: '
  IFS= read -r answer <"$input" || answer=""
  case "$answer" in
    y* | Y* | j* | J*) ;;
    *)
      echo "Nothing was changed."
      exit 0
      ;;
  esac
fi

# --- Restoring ----------------------------------------------------------------

# failed <what>: stops with the way to try again.
failed() {
  echo >&2
  echo "$1 Mühlhausen was left stopped." >&2
  echo "Look at  docker compose logs database  and run the restore again." >&2
  exit 1
}

echo "Stopping the backend and the frontend"
docker compose stop backend frontend
echo "Starting the database"
docker compose up -d --wait database || failed "The database did not start."

echo "Replacing the database"
# shellcheck disable=SC2016 # expanded inside the container
docker compose exec -T database sh -c \
  'dropdb -U "$POSTGRES_USER" --if-exists --force "$POSTGRES_DB" && createdb -U "$POSTGRES_USER" "$POSTGRES_DB"' \
  || failed "The database could not be emptied."
# shellcheck disable=SC2016 # expanded inside the container
docker compose exec -T database sh -c \
  'psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null' <"$work/database.sql" \
  || failed "The dump could not be read into the database."

echo "Starting Mühlhausen"
if docker compose up -d --wait; then
  echo
  echo "Restored. .env was not changed; the one from the backup can be shown with:"
  echo "  tar -xzOf $archive .env"
else
  echo >&2
  echo "The containers did not all become healthy. Look at the logs:" >&2
  echo "  docker compose logs --tail 50 backend" >&2
  echo "A backup from a newer version of Mühlhausen needs that version: set it in .env" >&2
  echo "(MUEHLHAUSEN_VERSION) and run  sh update.sh" >&2
  exit 1
fi
