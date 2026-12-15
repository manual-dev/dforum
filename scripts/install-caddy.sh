#!/bin/sh
set -eu

version=2.11.9
binary=bin/caddy

if [ ! -f "$binary" ]; then
  mkdir -p bin
  curl -fsSL \
    "https://github.com/caddyserver/caddy/releases/download/v${version}/caddy_${version}_linux_amd64.tar.gz" |
    tar -xz -C bin -f - caddy
fi

chmod +x "$binary"
