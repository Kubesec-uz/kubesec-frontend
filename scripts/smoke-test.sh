#!/bin/sh
# Smoke test for a running app (CI runs it against the freshly built container):
#   scripts/smoke-test.sh <web|admin> <base-url> [timeout-seconds]
# Waits until the server answers, then checks GET /:
#   web:   a redirect to a language (/uz, /ru or /en: step 19, next-intl), whose page answers 200
#   admin: a redirect to /signin
# and that a malformed address is a 404, not a 500 (D-19.101; the standalone server of the image
# failed where the one of the browser tests did not).
set -eu

app="${1:?usage: smoke-test.sh <web|admin> <base-url> [timeout-seconds]}"
base="${2:?usage: smoke-test.sh <web|admin> <base-url> [timeout-seconds]}"
timeout="${3:-60}"

case "$app" in
  web | admin) ;;
  *)
    echo "unknown app: $app" >&2
    exit 2
    ;;
esac

elapsed=0
until curl -s -o /dev/null "$base/"; do
  if [ "$elapsed" -ge "$timeout" ]; then
    echo "FAIL $app: no answer from $base within ${timeout}s" >&2
    exit 1
  fi
  sleep 1
  elapsed=$((elapsed + 1))
done

for path in '/%E0%A4%A' '/uz/%E0%A4%A' '/users/%zz' '/api/%E0%A4%A' '/_next/static/%E0%A4%A'; do
  status="$(curl -s -o /dev/null -w '%{http_code}' "$base$path")"
  if [ "$status" != 404 ]; then
    echo "FAIL $app: GET $path -> $status, not 404" >&2
    exit 1
  fi
done

# -w prints "<status> <redirect target>"; curl does not follow redirects here.
result="$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$base/")"
status="${result%% *}"
location="${result#* }"

if [ "$status" = "200" ]; then
  echo "OK $app: GET / -> 200 (after ${elapsed}s)"
  exit 0
fi
if [ "$app" = "web" ] && [ "${status#3}" != "$status" ]; then
  case "${location#"$base"}" in
    /uz | /ru | /en)
      page="$(curl -s -o /dev/null -w '%{http_code}' "$location")"
      if [ "$page" = "200" ]; then
        echo "OK $app: GET / -> $status $location -> 200 (after ${elapsed}s)"
        exit 0
      fi
      echo "FAIL $app: GET / -> $status $location -> $page" >&2
      exit 1
      ;;
  esac
fi
if [ "$app" = "admin" ] && [ "${status#3}" != "$status" ]; then
  case "$location" in
    */signin*)
      echo "OK $app: GET / -> $status $location (after ${elapsed}s)"
      exit 0
      ;;
  esac
fi
echo "FAIL $app: GET / -> $status ${location:-}" >&2
exit 1
