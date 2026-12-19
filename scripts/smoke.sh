#!/bin/sh
set -eu

base=http://127.0.0.1:3030

html=$(curl -fsS "$base/")
printf '%s' "$html" | grep -q '<h1[^>]*>dforum</h1>'
stylesheets=$(printf '%s' "$html" | grep -o '/public/file/[^" ]*\.css')
found_root_stylesheet=

for stylesheet in $stylesheets; do
  if curl -fsS "$base$stylesheet" | grep -q 'color-scheme: light'; then
    found_root_stylesheet=1
  fi
done

[ "$found_root_stylesheet" = 1 ]

status=$(curl -sS -o /dev/null -w '%{http_code}' "$base/missing")
[ "$status" = 404 ]

printf 'Smoke check passed.\n'
