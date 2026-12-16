#!/bin/sh
set -eu

sh scripts/install-caddy.sh
setsid node \
  --import ./src/framework/nodeLoader.js \
  --watch \
  --watch-path=src/app \
  --watch-path=src/framework \
  src/framework/index.jsx &
server_pid=$!

stop_server() {
  trap - EXIT INT TERM
  /bin/kill -TERM -- "-$server_pid" 2>/dev/null || true
  wait "$server_pid" 2>/dev/null || true
}

trap stop_server EXIT INT TERM
bin/caddy run --config config/Caddyfile
