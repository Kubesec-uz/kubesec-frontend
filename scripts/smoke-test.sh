#!/bin/sh
# Smoke test for a running app (CI runs it against the freshly built container):
#   scripts/smoke-test.sh <web|admin> <base-url> [timeout-seconds]
# Waits until the server answers, then checks GET /:
#   web:   200
#   admin: 200 (the placeholder admin, without Keycloak) or a redirect to /signin (with Keycloak)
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

# -w prints "<status> <redirect target>"; curl does not follow redirects here.
result="$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "$base/")"
status="${result%% *}"
location="${result#* }"

if [ "$status" = "200" ]; then
  echo "OK $app: GET / -> 200 (after ${elapsed}s)"
  exit 0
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
