#!/usr/bin/env bash
# Installs the game with deploy/install.sh and real containers, registers a player,
# saves a game, backs it up, restores the backup, installs again and checks that the
# game is still there.
# Needs both images under their published names with the tag `install-test`:
#
#   scripts/install-test.sh
set -euo pipefail
repository="$(cd "$(dirname "$0")/.." && pwd)"
port="${INSTALL_TEST_PORT:-18081}"
work="$(mktemp -d)"
place="$work/muehlhausen"
# Other containers than those of an installation on this machine.
export COMPOSE_PROJECT_NAME=muehlhausen-install-test
export MUEHLHAUSEN_SOURCE="file://$repository/deploy"

cleanup() {
  status=$?
  if [[ -f "$place/compose.yaml" ]]; then
    cd "$place"
    if ((status > 0)); then docker compose logs --no-color --tail 40 || true; fi
    docker compose down >/dev/null 2>&1 || true
    # The database's files belong to a user of its container.
    docker run --rm --volume "$place:/place" postgres:18-alpine rm -rf /place/data || true
  fi
  cd /
  rm -rf "$work"
}
trap cleanup EXIT

save() {
  curl --silent --show-error --fail --noproxy 127.0.0.1 --max-time 15 --retry 15 --retry-delay 1 \
    --cookie "$work/cookies" -H 'Content-Type: application/json' "$@" "http://127.0.0.1:$port/api/save"
}
expect() {
  if [[ "$2" != "$3" ]]; then echo "  FAIL  $1 (expected '$3', got '$2')"; exit 1; fi
  echo "  ok    $1"
}

cd "$work"
# Place, subfolder, version, port, password, start.
printf '%s\n' 2 "" install-test "$port" "" y | sh "$repository/deploy/install.sh"
cd "$place"
curl --silent --show-error --fail --noproxy 127.0.0.1 --max-time 15 --cookie-jar "$work/cookies" --output /dev/null \
  -H 'Content-Type: application/json' -d '{"name":"Install","password":"install-test","address":"install@example.org"}' "http://127.0.0.1:$port/api/account"
save -X PUT -H 'Save-Version: 0' -d '{"game":"first"}'
expect "the game is saved" "$(save)" '{"game":"first"}'

sh backup.sh
save -X PUT -H 'Save-Version: 1' -d '{"game":"second"}'
sh restore.sh --yes backups/muehlhausen-*.tar.gz
expect "the backup is restored" "$(save)" '{"game":"first"}'

printf '%s\n' "" "" "" y | sh "$repository/deploy/install.sh"
expect "a second setup keeps the game" "$(save)" '{"game":"first"}'
echo "All checks passed"
