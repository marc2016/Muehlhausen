#!/bin/sh
#
# Sets up Mühlhausen on a server and is the way back to an installation later. Run
# it in a terminal on the server, with Docker installed:
#
#   curl -fsSLO https://raw.githubusercontent.com/marc2016/Muehlhausen/main/deploy/install.sh
#   sh install.sh          a menu: install, install with the data of a backup, or
#                          manage an installation in this folder or a subfolder
#   sh install.sh --setup  no menu, straight to the questions of the setup
#
# In a folder that holds an installation already, it opens the menu of update.sh:
# update, switch the version, back up, restore, change settings, start, stop and more.
# The setup downloads compose.yaml, update.sh, backup.sh, restore.sh and the
# settings template, creates the data folder, asks for the settings and writes
# them to .env. It changes nothing outside the folder it installs into, and it can
# be run again. Without a terminal there is no menu, only the setup.

set -eu

source_url="${MUEHLHAUSEN_SOURCE:-https://raw.githubusercontent.com/marc2016/Muehlhausen/main/deploy}"

show_menu=yes
for argument in "$@"; do
  case "$argument" in
    --setup) show_menu=no ;;
    -h | --help)
      if [ -f "$0" ]; then
        sed -n '3,/^$/p' "$0" | sed -e '/^$/d' -e 's/^# \{0,1\}//'
      else
        echo "See $source_url/install.sh"
      fi
      exit 0
      ;;
    *)
      echo "Unknown option: $argument" >&2
      exit 1
      ;;
  esac
done

# Answers come from the terminal, also when the script itself arrives on standard
# input (curl ... | sh).
if [ -t 0 ]; then
  input=/dev/stdin
elif (: </dev/tty) 2>/dev/null; then
  input=/dev/tty
elif [ -f "$0" ]; then
  input=/dev/stdin
else
  echo "Run this script in a terminal: it asks a few questions." >&2
  exit 1
fi

# ask <question> <default>: prints the answer, or the default for an empty one.
ask() {
  printf '%s [%s]: ' "$1" "$2" >&2
  IFS= read -r answer <"$input" || answer=""
  printf '%s' "${answer:-$2}"
}

# ask_secret <question>: like ask, without showing what is typed.
ask_secret() {
  printf '%s: ' "$1" >&2
  if [ "$input" != /dev/stdin ] || [ -t 0 ]; then stty -echo <"$input" 2>/dev/null || true; fi
  IFS= read -r answer <"$input" || answer=""
  if [ "$input" != /dev/stdin ] || [ -t 0 ]; then stty echo <"$input" 2>/dev/null || true; fi
  echo >&2
  printf '%s' "$answer"
}

# setting <name>: the value the name has in .env, without quotes.
setting() {
  sed -n "s/^$1=//p" .env | head -n 1 | sed "s/^'\(.*\)'\$/\1/"
}

# default <name> <value>: the value in .env, or the given one when it is missing.
default() {
  value="$(setting "$1")"
  printf '%s' "${value:-$2}"
}

# --- The setup ----------------------------------------------------------------

# setup <now|later>: asks and installs. With "later" it does not offer to start.
setup() {
  # Where to install: this folder or a subfolder of it. A folder that holds an
  # installation already is offered first, so that running the script again there
  # changes that installation.
  here="$(pwd)"
  if [ -f compose.yaml ] || [ -f .env ]; then
    default_place=1
  else
    default_place=2
  fi
  echo "Where should Mühlhausen be installed?"
  echo "  1) in this folder: $here"
  echo "  2) in a subfolder of it"
  place="$(ask "Choose 1 or 2" "$default_place")"
  case "$place" in
    1) ;;
    2)
      folder="$(ask "Name of the subfolder" "muehlhausen")"
      mkdir -p "$folder"
      cd "$folder"
      ;;
    *)
      echo "Answer 1 or 2." >&2
      exit 1
      ;;
  esac
  echo "Installing into $(pwd)"
  echo

  echo "Downloading compose.yaml"
  curl -fsSL -o compose.yaml.new "$source_url/compose.yaml"
  if [ -f compose.yaml ] && ! cmp -s compose.yaml compose.yaml.new; then
    mv compose.yaml compose.yaml.previous
    echo "The one before is kept as compose.yaml.previous"
  fi
  mv compose.yaml.new compose.yaml
  if curl -fsSL -o update.sh.new "$source_url/update.sh" 2>/dev/null; then
    mv update.sh.new update.sh
    chmod +x update.sh
    echo "Downloading update.sh, which updates this installation later"
  else
    rm -f update.sh.new
    echo "update.sh could not be downloaded. To fetch it later, run in $(pwd):" >&2
    echo "  curl -fsSLO $source_url/update.sh" >&2
  fi
  for helper in backup.sh restore.sh; do
    if curl -fsSL -o "$helper.new" "$source_url/$helper" 2>/dev/null; then
      mv "$helper.new" "$helper"
      chmod +x "$helper"
    else
      rm -f "$helper.new"
      echo "$helper could not be downloaded. To fetch it later, run in $(pwd):" >&2
      echo "  curl -fsSLO $source_url/$helper" >&2
    fi
  done
  if [ -f backup.sh ] && [ -f restore.sh ]; then
    echo "Downloading backup.sh and restore.sh, which back up and restore the data"
  fi

  new_settings=no
  if [ -f .env ]; then
    echo "Keeping the existing .env; your answers below update it"
  else
    echo "Downloading the settings template"
    curl -fsSL -o .env.new "$source_url/.env.example"
    mv .env.new .env
    new_settings=yes
  fi
  chmod 600 .env

  mkdir -p data
  echo "The database will keep its files in $(pwd)/data"
  echo

  version="$(ask "Version to run (edge for the newest build, or a release such as 1.2.3)" "$(default MUEHLHAUSEN_VERSION edge)")"

  port="$(ask "Port on this machine" "$(default MUEHLHAUSEN_PORT 8081)")"

  password="$(setting MUEHLHAUSEN_DB_PASSWORD)"
  if [ -n "$password" ]; then
    echo "Keeping the database password that is already in .env"
  else
    if [ -n "$(ls -A data 2>/dev/null)" ]; then
      echo "The data folder is not empty: enter the password this database was created with."
    fi
    password="$(ask_secret "Database password (leave empty to generate one)")"
    if [ -z "$password" ]; then
      password="$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 32)"
      echo "Generated a password; it is stored in .env"
    fi
    case "$password" in
      *"'"*)
        echo "The password must not contain a single quote (')." >&2
        exit 1
        ;;
    esac
  fi

  # The code that makes a player an admin: made once and kept. One
  # that was emptied on purpose stays empty.
  admin_code="$(setting MUEHLHAUSEN_ADMIN_CODE)"
  if [ -z "$admin_code" ] && { [ "$new_settings" = yes ] || ! grep -q '^MUEHLHAUSEN_ADMIN_CODE=' .env; }; then
    admin_code="$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 20)"
    echo "Generated the admin code; it is stored in .env"
  fi

  # Rewrites the settings and leaves every other line of .env as it is; a setting
  # that .env lacks is appended.
  MH_PASSWORD="$password" MH_VERSION="$version" MH_PORT="$port" MH_CODE="$admin_code" awk '
    BEGIN {
      value["MUEHLHAUSEN_DB_PASSWORD"] = "\047" ENVIRON["MH_PASSWORD"] "\047"
      value["MUEHLHAUSEN_VERSION"] = ENVIRON["MH_VERSION"]
      value["MUEHLHAUSEN_PORT"] = ENVIRON["MH_PORT"]
      value["MUEHLHAUSEN_ADMIN_CODE"] = ENVIRON["MH_CODE"] == "" ? "" : "\047" ENVIRON["MH_CODE"] "\047"
    }
    { name = $0; sub(/=.*/, "", name) }
    /^[A-Z_]+=/ && name in value { if (!(name in written)) print name "=" value[name]; written[name] = 1; next }
    { print }
    END { for (name in value) if (!(name in written)) print name "=" value[name] }
  ' .env >.env.new
  chmod 600 .env.new
  mv .env.new .env
  echo
  echo "Settings written to $(pwd)/.env"

  if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
    echo "Docker with the Compose plugin was not found. Install it, then run in $(pwd):"
    echo "  docker compose up -d"
    return 0
  fi

  if [ "$1" = later ]; then return 0; fi

  start="$(ask "Start Mühlhausen now? (y/n)" "y")"
  case "$start" in
    y* | Y* | j* | J*)
      if docker compose up -d --wait; then
        echo
        echo "Mühlhausen is running on port $port. Put your reverse proxy with TLS in front of it."
        echo "It must let WebSocket connections through, or players do not see each other."
        echo "To become an admin, open the game with #admin at the end of its address, make an"
        echo "account and enter MUEHLHAUSEN_ADMIN_CODE from .env."
        if [ -f update.sh ]; then
          echo "To update or change Mühlhausen later, run in $(pwd):  sh update.sh"
        fi
        if [ -f backup.sh ]; then
          echo "To back up its data, run there:  sh backup.sh"
        fi
      else
        echo
        echo "Starting failed; the message above says why. If the port is taken, run this script" >&2
        echo "again and choose another one." >&2
        exit 1
      fi
      ;;
    *)
      echo "To start it later, run in $(pwd):"
      echo "  docker compose up -d"
      ;;
  esac
}

# --- The menu -----------------------------------------------------------------

# is_installation <folder>: whether Mühlhausen, and not some other program with a
# compose.yaml, is installed there.
is_installation() {
  [ -f "$1/compose.yaml" ] && [ -f "$1/.env" ] && grep -qi muehlhausen "$1/compose.yaml"
}

# manage <folder>: goes on with the menu of the installation there. An update.sh
# that is older than the newest one replaces itself.
manage() {
  cd "$1"
  if [ ! -f update.sh ]; then
    if ! curl -fsSL -o update.sh.new "$source_url/update.sh"; then
      rm -f update.sh.new
      echo "update.sh could not be downloaded. Nothing was changed." >&2
      exit 1
    fi
    mv update.sh.new update.sh
    chmod +x update.sh
  fi
  exec sh ./update.sh <"$input"
}

# ask_backup: asks for the backup a new installation is to start with, as $archive.
ask_backup() {
  if ! command -v docker >/dev/null 2>&1 || ! docker compose version >/dev/null 2>&1; then
    echo "Docker with the Compose plugin was not found. Install it first." >&2
    return 1
  fi
  echo "Copy the backup, a file such as muehlhausen-20261212-030000.tar.gz, to this machine."
  archive="$(ask "Path of the backup (empty: back)" "")"
  # shellcheck disable=SC2088 # typed by a person, so the shell has not expanded it
  case "$archive" in
    "") return 1 ;;
    "~/"*) archive="$HOME/${archive#"~/"}" ;;
    /*) ;;
    *) archive="$(pwd)/$archive" ;;
  esac
  if ! tar -tzf "$archive" 2>/dev/null | grep -q 'backup-info$'; then
    echo "$archive is not a backup made by backup.sh. Nothing was changed." >&2
    return 1
  fi
}

# setup_with_backup: installs and puts the backup $archive in. Not to be called in
# a condition, where the shell would go on after an error.
setup_with_backup() {
  echo
  setup later
  if [ ! -f restore.sh ]; then
    echo "Without restore.sh the backup cannot be put back; run this script again." >&2
    exit 1
  fi
  echo
  sh ./restore.sh "$archive" <"$input"
}

menu() {
  if is_installation .; then manage .; fi
  found="$(for folder in */; do
    if is_installation "${folder%/}"; then printf '%s\n' "${folder%/}"; fi
  done)"
  while :; do
    echo "What do you want to do?"
    echo
    echo "  1) Install Mühlhausen"
    echo "  2) Install it with the data of a backup, e.g. from another server"
    if [ -n "$found" ]; then
      printf '%s\n' "$found" | awk '{ printf "  %d) Manage the installation in %s: update, back up, settings ...\n", NR + 2, $0 }'
      suggested=3
    else
      suggested=1
    fi
    echo "  0) Quit"
    printf 'Choose [%s]: ' "$suggested" >&2
    if ! IFS= read -r choice <"$input"; then
      echo
      return 0
    fi
    echo
    choice="${choice:-$suggested}"
    case "$choice" in
      0 | q | Q) return 0 ;;
      1)
        setup now
        return 0
        ;;
      2)
        if ask_backup; then
          setup_with_backup
          return 0
        fi
        ;;
      [3-9] | [1-9][0-9])
        folder="$(printf '%s\n' "$found" | sed -n "$((choice - 2))p")"
        if [ -n "$folder" ]; then manage "$folder"; fi
        echo "Choose a number from the menu."
        ;;
      *) echo "Choose a number from the menu." ;;
    esac
    echo
  done
}

echo "Mühlhausen setup"
echo
if [ "$show_menu" = yes ] && { [ -t 0 ] || [ "$input" = /dev/tty ]; }; then
  menu
else
  setup now
fi
