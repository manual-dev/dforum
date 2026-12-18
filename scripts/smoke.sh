#!/bin/sh
set -eu

base=http://127.0.0.1:3030

html=$(curl -fsS "$base/")
printf '%s' "$html" | grep -q '<h1[^>]*>dforum</h1>'
stylesheet=$(printf '%s' "$html" | grep -o '/public/stylesheet?id=[^" ]*' | head -n 1)
curl -fsS "$base$stylesheet" | grep -q 'color-scheme: light'

status=$(curl -sS -o /dev/null -w '%{http_code}' "$base/missing")
[ "$status" = 404 ]

printf 'Smoke check passed.\n'
