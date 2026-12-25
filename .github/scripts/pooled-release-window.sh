#!/usr/bin/env bash
# Usage: pooled-release-window.sh [UTC current time, ISO 8601]
# Emit the current permitted release window, or fail outside the recovery grace.
set -euo pipefail
now=${1:-$(date -u +%FT%TZ)}
read -r day hour < <(date -u -d "$now" '+%Y%m%d %H')
slot=$((10#$hour / 6 * 6))
# Both scheduled triggers and manual recovery are limited to the first two
# hours of the slot. A severely delayed run must not publish in between.
if (( 10#$hour - slot >= 2 )); then
  echo "Outside the pooled release recovery window" >&2
  exit 2
fi
printf '%s-%02d\n' "$day" "$slot"
