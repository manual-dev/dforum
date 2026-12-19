#!/bin/sh
set -eu

exec node \
  --watch \
  --watch-path=src/app \
  --watch-path=src/framework \
  src/framework/start.js
