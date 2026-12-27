#!/usr/bin/env bash
set -euo pipefail
exec node "$(dirname "$0")/deck.mjs" build "${CERUNE_REPO:-}"
