#!/bin/sh
#
# Backs up a Mühlhausen that runs from compose.yaml: a dump of the database
# with the saved games and notes, .env and compose.yaml, together in one archive
# backups/muehlhausen-<date>-<time>.tar.gz. Mühlhausen keeps running. Run it in
# the folder that holds compose.yaml and .env; the script itself may lie elsewhere:
#
#   sh backup.sh                   write a backup into ./backups
#   sh backup.sh --to /mnt/backup  write it into another folder
#   sh backup.sh --keep 7          then delete all but the newest 7 backups there
#
# It asks nothing, so it can run from a timer. The archive holds the
# secrets of .env: only its owner may read it. Put it back with restore.sh.

set -eu

source_url="${MUEHLHAUSEN_SOURCE:-https://raw.githubusercontent.com/marc2016/Muehlhausen/main/deploy}"

target=""
keep=""
while [ $# -gt 0 ]; do
  case "$1" in
    --to)
      [ $# -ge 2 ] || { echo "--to needs a folder." >&2; exit 1; }
      target="$2"
      shift
      ;;
    --keep)
      [ $# -ge 2 ] || { echo "--keep needs a number." >&2; exit 1; }
      keep="$2"
      shift
      ;;
    -h | --help)
      if [ -f "$0" ]; then
        sed -n '3,/^$/p' "$0" | sed -e '/^$/d' -e 's/^# \{0,1\}//'
      else
        echo "See $source_url/backup.sh"
      fi
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      exit 1
      ;;
  esac
  shift
done
case "$keep" in
  "") ;;
  *[!0-9]* | 0)
    echo "--keep needs a number of 1 or more." >&2
    exit 1
    ;;
esac

# The folder: the current one if it holds an installation, else the one the
# script lies in (a timer may call it by its full path from elsewhere).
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

# setting <name>: the value the name has in .env, without quotes.
setting() {
  sed -n "s/^$1=//p" .env | head -n 1 | sed "s/^'\(.*\)'\$/\1/"
}

target="${target:-backups}"
umask 077
mkdir -p "$target"
target="$(cd "$target" && pwd)"
name="muehlhausen-$(date +%Y%m%d-%H%M%S).tar.gz"
archive="$target/$name"

work="$(mktemp -d)"
trap 'rm -rf "$work"; rm -f "$archive.partial"' EXIT
trap 'exit 130' INT TERM

echo "Backing up Mühlhausen in $(pwd)"

# One snapshot of the database, taken inside its container while it runs.
echo "Dumping the database"
# shellcheck disable=SC2016 # expanded inside the container
if ! docker compose exec -T database sh -c \
  'pg_dump --no-owner --no-privileges -U "$POSTGRES_USER" -d "$POSTGRES_DB"' >"$work/database.sql" \
  || [ ! -s "$work/database.sql" ]; then
  echo "The database could not be dumped. Is it running? Start it with: docker compose up -d" >&2
  echo "No backup was written." >&2
  exit 1
fi

cp .env "$work/.env"
cp compose.yaml "$work/compose.yaml"
{
  echo "date=$(date '+%Y-%m-%d %H:%M:%S %z')"
  echo "version=$(setting MUEHLHAUSEN_VERSION)"
} >"$work/backup-info"

tar -czf "$archive.partial" -C "$work" backup-info database.sql .env compose.yaml
chmod 600 "$archive.partial"
mv "$archive.partial" "$archive"
echo "Backup written to $archive ($(du -h "$archive" | cut -f 1))"

if [ -n "$keep" ]; then
  # The names sort by time; the oldest come first.
  count="$(find "$target" -maxdepth 1 -type f -name 'muehlhausen-*.tar.gz' | wc -l)"
  if [ "$count" -gt "$keep" ]; then
    find "$target" -maxdepth 1 -type f -name 'muehlhausen-*.tar.gz' | sort | head -n "$((count - keep))" |
      while IFS= read -r old; do
        rm -f "$old"
        echo "Removed the older backup $old"
      done
  fi
fi
