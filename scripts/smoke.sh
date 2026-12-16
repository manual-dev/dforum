#!/bin/sh
set -eu

base=http://127.0.0.1:3030

curl -fsS "$base/" | grep -q '<h1[^>]*>dforum</h1>'
curl -fsS "$base/public/style.css" | grep -q 'color-scheme: light'

status=$(curl -sS -o /dev/null -w '%{http_code}' "$base/missing")
[ "$status" = 404 ]

printf 'Smoke check passed.\n'
