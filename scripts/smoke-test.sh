#!/usr/bin/env bash
# Starts the frontend and the backend container and checks from the outside,
# through the frontend's port only, that they work together.
#
#   scripts/smoke-test.sh              build both images, then test them
#   scripts/smoke-test.sh --no-build   test images that exist already (as CI does);
#                                      MUEHLHAUSEN_BACKEND_IMAGE and
#                                      MUEHLHAUSEN_FRONTEND_IMAGE name them
#
# SMOKE_VERSION, if set, is the version both images must report. SMOKE_PORT sets
# the local port of the frontend (default 18080). The test runs as a Compose
# project of its own and removes it afterwards.
set -euo pipefail
cd "$(dirname "$0")/.."

build=(--build)
case "${1:-}" in
  "") ;;
  --no-build) build=(--no-build) ;;
  *) echo "Unknown option: $1" >&2; exit 2 ;;
esac

export MUEHLHAUSEN_PORT="${SMOKE_PORT:-18080}"
# Another port than a database for development has.
export MUEHLHAUSEN_DB_PORT="${SMOKE_DB_PORT:-15432}"
base="http://127.0.0.1:${MUEHLHAUSEN_PORT}"
compose=(docker compose -p muehlhausen-smoke)
work="$(mktemp -d)"
failures=0

cleanup() {
  if ((failures > 0)); then "${compose[@]}" logs --no-color --tail 40 || true; fi
  "${compose[@]}" down --volumes >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

# check <description> <actual> <expected, as an extended regular expression>
check() {
  if [[ "$2" =~ ^($3)$ ]]; then
    echo "  ok    $1"
  else
    echo "  FAIL  $1 (expected $3, got '$2')"
    failures=$((failures + 1))
  fi
}
# Fetches a path and prints the status. Never goes through a configured proxy.
status() {
  curl --silent --noproxy 127.0.0.1 --max-time 15 --output "$work/body" \
    --dump-header "$work/headers" --write-out '%{http_code}' "$base$1" || true
}
header() { awk -v name="$1:" 'tolower($1) == tolower(name) {sub(/^[^:]*: */, ""); sub(/\r$/, ""); print}' "$work/headers"; }
field() { grep -o "\"$1\":\"[^\"]*\"" "$work/body" | cut -d'"' -f4 || true; }
health() { docker inspect --format '{{.State.Health.Status}}' "$("${compose[@]}" ps --quiet "$1")"; }

"${compose[@]}" up --detach --wait "${build[@]}" || { failures=1; exit 1; }

echo "Containers"
for part in database backend frontend; do
  check "$part is healthy" "$(health "$part")" "healthy"
  # The database starts as root and gives that up for its own process.
  if [[ "$part" != database ]]; then
    check "$part does not run as root" "$("${compose[@]}" exec -T "$part" id -u)" "[1-9][0-9]*"
  fi
done
check "the backend does not deliver the game" \
  "$("${compose[@]}" exec -T frontend curl -s -o /dev/null -w '%{http_code}' http://backend:8080/)" "404"

echo "Game"
check "/ answers 200" "$(status /)" "200"
check "/ is the game page" "$(grep -c '<div id="game"' "$work/body" || true)" "1"
check "/ must be revalidated" "$(header Cache-Control)" "no-cache"
manifest="$(grep -o '[^"]*webmanifest' "$work/body" || true)"
asset="$(grep -o '/assets/[^"]*\.js' "$work/body" | head -1 || true)"
check "$asset answers 200" "$(status "${asset:-/assets/none.js}")" "200"
check "$asset may be cached for a year" "$(header Cache-Control)" "public, max-age=31536000, immutable"
if [[ -n "${SMOKE_VERSION:-}" ]]; then
  check "the game has version $SMOKE_VERSION" "$(grep -cF "$SMOKE_VERSION" "$work/body" | sed 's/^[1-9].*/yes/')" "yes"
fi
check "${manifest:-the manifest} answers 200" "$(status "${manifest:-/none}")" "200"
check "it is a manifest" "$(header Content-Type)" "application/manifest\+json.*"
for page in admin konto; do
  check "/$page/ answers 200" "$(status "/$page/")" "200"
  check "/$page answers 200 too" "$(status "/$page")" "200"
  check "/$page must be revalidated" "$(header Cache-Control)" "no-cache"
done
check "a missing file answers 404" "$(status /assets/missing.js)" "404"

echo "API through the frontend"
check "/api/info answers 200" "$(status /api/info)" "200"
check "/api/info comes from the backend" "$(field name)" "Mühlhausen"
if [[ -n "${SMOKE_VERSION:-}" ]]; then
  check "the backend has version $SMOKE_VERSION" "$(field version)" "${SMOKE_VERSION//./\\.}"
fi
check "an unknown API path answers 404" "$(status /api/unknown)" "404"
check "/api/notes refuses who is no admin" "$(status /api/notes)" "403"
check "/api/admin/overview refuses who is not signed in" "$(status /api/admin/overview)" "401"
check "/healthz answers 200" "$(status /healthz)" "200"
player=(curl --silent --noproxy 127.0.0.1 --max-time 15 --cookie "$work/cookies" --cookie-jar "$work/cookies")
check "a player can register" "$("${player[@]}" -H 'Content-Type: application/json' \
  -d '{"name":"Smoke","password":"smoke-test","address":"smoke@example.org"}' -o /dev/null -w '%{http_code}' "$base/api/account")" "200"
play=(-H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13'
  -H 'Sec-WebSocket-Key: bXVlaGxoYXVzZW4tdGVzdA==' "$base/api/play")
check "/api/play refuses who is not signed in" \
  "$(curl --silent --noproxy 127.0.0.1 --max-time 3 --http1.1 -o /dev/null -w '%{http_code}' "${play[@]}" || true)" "401"
# curl keeps the accepted connection open, so --max-time ends it.
greeting="$(curl --silent --noproxy 127.0.0.1 --max-time 3 --http1.1 --include --output - \
  --cookie "$work/cookies" "${play[@]}" | tr -d '\0' || true)"
check "/api/play opens a WebSocket" "$(head -1 <<<"$greeting" | cut -d' ' -f2)" "101"
check "/api/play greets the player" "$(grep -ac '"type":"welcome"' <<<"$greeting" || true)" "1"

echo "Saved games"
save=("${player[@]}" "$base/api/save")
check "a game can be saved" "$("${save[@]}" -X PUT -H 'Save-Version: 0' -H 'Content-Type: application/json' -d '{"smoke":"yes"}' -o /dev/null -w '%{http_code}')" "204"
"${compose[@]}" up --detach --wait --no-build --force-recreate database backend >/dev/null 2>&1 || true
# The frontend may remember the old container's address for ten seconds.
for _ in {1..15}; do
  kept="$("${save[@]}" || true)"
  if [[ "$kept" == '{"smoke"'* ]]; then break; fi
  sleep 1
done
check "it is still there in new containers" "$kept" '\{"smoke":"yes"\}'

echo "With the backend stopped"
"${compose[@]}" stop backend >/dev/null 2>&1
check "/ still answers 200" "$(status /)" "200"
check "/healthz still answers 200" "$(status /healthz)" "200"
check "/api/info answers with a gateway error" "$(status /api/info)" "502|504"

echo
if ((failures > 0)); then echo "$failures check(s) failed"; exit 1; fi
echo "All checks passed"
