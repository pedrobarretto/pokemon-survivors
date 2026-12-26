#!/bin/sh
# macOS ran out of file descriptors watching ~11k assets (spawn EBADF).
# Keep polling there. Elsewhere let the OS report changes, unless overridden.
if [ "$(uname -s)" = Darwin ]; then
  export CHOKIDAR_USEPOLLING="${CHOKIDAR_USEPOLLING:-true}"
fi
# Chokidar otherwise checks every text file every 100 ms while idle.
export CHOKIDAR_INTERVAL="${CHOKIDAR_INTERVAL:-1000}"

exec npx --yes wrangler@4.154.0 dev --config worker/wrangler.jsonc --port 8797 "$@"
