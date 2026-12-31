#!/usr/bin/env bash
# Pushes an image to the registry, and tries again when the registry refuses it:
# ghcr.io sometimes answers "denied" or "blob unknown" to a push that is fine.
#
#   TAGS=... LABELS=... PLATFORMS=... scripts/push-image.sh <folder> [option for docker]...
#
# TAGS and LABELS have one entry a line. PUSH_PAUSE is the wait before the second
# try in seconds (default 15); it doubles with every try.
set -euo pipefail

folder="$1"
shift
arguments=(--platform "$PLATFORMS" --provenance mode=max --push "$@")
while IFS= read -r tag; do
  if [[ -n "$tag" ]]; then arguments+=(--tag "$tag"); fi
done <<<"$TAGS"
while IFS= read -r label; do
  if [[ -n "$label" ]]; then arguments+=(--label "$label"); fi
done <<<"$LABELS"

pause="${PUSH_PAUSE:-15}"
for try in 1 2 3 4 5; do
  if docker buildx build "${arguments[@]}" "$folder"; then exit 0; fi
  if ((try < 5)); then
    echo "Push $try of 5 failed; trying again in $pause seconds" >&2
    sleep "$pause"
    pause=$((pause * 2))
  fi
done
echo "The registry refused the image five times" >&2
exit 1
