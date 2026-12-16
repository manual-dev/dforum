#!/bin/sh
set -eu

sh scripts/install-caddy.sh
node \
  --import ./src/framework/jsx/nodeLoader.js \
  --watch \
  --watch-path=src/app \
  --watch-path=src/framework \
  src/framework/index.jsx &
server_pid=$!

stop_server() {
  kill "$server_pid" 2>/dev/null || true
  wait "$server_pid" 2>/dev/null || true
}

trap stop_server EXIT INT TERM
bin/caddy run --config config/Caddyfile
