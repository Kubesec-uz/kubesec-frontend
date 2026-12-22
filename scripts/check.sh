#!/bin/sh
# Runs on this machine the tests that GitHub Actions no longer runs on every push (the
# organisation's Actions minutes ran out; D-19.53). Run it before every push:
#
#   scripts/check.sh          Prettier, then lint, typecheck and unit tests (Turbo)
#   scripts/check.sh --e2e    the same, then the Playwright browser tests: generates the HLS
#                             test stream if it is missing (needs ffmpeg), builds web and admin
#                             in mock mode, runs the Playwright suite on a quarter of the
#                             logical cores (E2E_WORKERS=<n or n%> to change it)
#
# The same jobs can still run on GitHub by hand: Actions → Tests → Run workflow (tests.yml).
# The e2e build writes apps/web/.next and apps/admin/.next in mock mode, the mode `make dev`
# and the e2e suite use.
set -eu

e2e=false
case "${1:-}" in
  "") ;;
  --e2e) e2e=true ;;
  *)
    echo "usage: scripts/check.sh [--e2e]" >&2
    exit 2
    ;;
esac

cd "$(dirname "$0")/.."
export NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1

echo "== Prettier"
pnpm format:check
echo "== Lint, typecheck, unit tests"
pnpm exec turbo run lint typecheck test

if [ "$e2e" = true ]; then
  if [ ! -f apps/web/public/dev-hls/lesson.m3u8 ]; then
    echo "== HLS test stream"
    pnpm --filter @kubesec/web dev:hls
  fi
  echo "== Build web and admin (mock mode)"
  NEXT_PUBLIC_USE_MOCKS=true NEXT_PUBLIC_LESSON_HLS_URL=/dev-hls/lesson.m3u8 \
    pnpm --filter @kubesec/web --filter @kubesec/admin build
  # A quarter of the logical cores: the browsers share this machine with the web, admin and mock
  # API servers. Playwright's default, half, made long admin flows take three times as long
  # (9 s alone, up to 33 s) and run past the 30 s test timeout. E2E_WORKERS=<n or n%> overrides.
  echo "== Playwright (workers: ${E2E_WORKERS:-25%})"
  pnpm --filter @kubesec/e2e e2e --workers="${E2E_WORKERS:-25%}"
fi

echo "OK: everything passed"
