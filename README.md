# KubeSec.uz UI

[![CI](https://github.com/Kubesec-uz/kubesec-frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Kubesec-uz/kubesec-frontend/actions/workflows/ci.yml)

The KubeSec.uz learning site (`apps/web`) and its admin (`apps/admin`), built 1:1 from the design
package `kubesec-ui-design`. The UI is in Uzbek (Latin). All data is mock data from `lib/mock/`.

| Folder            | Package           | What it is                                     |
| ----------------- | ----------------- | ---------------------------------------------- |
| `apps/web`        | `@kubesec/web`    | Public site and learner cabinet (Next.js)      |
| `apps/admin`      | `@kubesec/admin`  | Admin panel (Next.js)                          |
| `packages/ui`     | `@kubesec/ui`     | Shared components; showcase at `/ui` in web    |
| `packages/tokens` | `@kubesec/tokens` | Design tokens and self-hosted fonts            |
| `e2e`             | `@kubesec/e2e`    | Playwright suite and the visual comparison     |
| `docs`            | —                 | Design decisions and the remaining differences |

## Requirements

- Node.js 22 (`>=22.12 <23`)
- pnpm 12 (`corepack enable`; the version is pinned in `package.json`)
- ffmpeg, only for the lesson test stream

```sh
pnpm install
```

## Run the web app

```sh
cp apps/web/.env.example apps/web/.env.local   # optional, see below
pnpm --filter @kubesec/web dev                 # http://localhost:3000
```

Without Keycloak settings, sign-in is a local stub: the forms go straight to the cabinet, and the
design's placeholder learner is shown. The `AUTH_*` variables in `.env.example` connect a real
Keycloak realm. They contain no secrets; fill them in `.env.local`, which git ignores.

## Run the admin app

```sh
cp apps/admin/.env.example apps/admin/.env.local   # optional
pnpm --filter @kubesec/admin dev                   # http://localhost:3001
```

Without Keycloak the design's placeholder admin is shown. With Keycloak, users need the realm role
in `AUTH_ADMIN_ROLE` (`kubesec-admin`). Set `NEXT_PUBLIC_WEB_URL=http://localhost:3000` to make the
"Oldindan ko'rish" links open the web app.

Run both apps together with `pnpm dev`.

## Lesson video: the local HLS test stream (dev only)

The lesson player plays HLS. For local work, generate a 30-second test stream. It needs ffmpeg;
no external URL is used:

```sh
pnpm --filter @kubesec/web dev:hls   # writes apps/web/public/dev-hls/
```

Then set the playlist in `apps/web/.env.local` (the example file already has it):

```sh
NEXT_PUBLIC_LESSON_HLS_URL=/dev-hls/lesson.m3u8
```

Restart `dev` after you change it. `NEXT_PUBLIC_*` values are built into the bundle, so for a
production build set the variable before `next build`. When it is empty, the player shows the
static state drawn in the design. The `dev-hls/` folder is git-ignored and is not in the Docker
image.

## Checks and unit tests

```sh
pnpm lint
pnpm typecheck
pnpm test           # Vitest: ui, tokens, web, admin
pnpm format:check
```

## Browser tests (Playwright)

The suite runs against production builds, which it serves on ports 3100 (web) and 3101 (admin),
so it does not clash with `dev`.

```sh
pnpm --filter @kubesec/e2e exec playwright install chromium   # once
NEXT_PUBLIC_LESSON_HLS_URL=/dev-hls/lesson.m3u8 pnpm build    # after code changes
pnpm e2e
```

It has three projects:

- **a11y:** every route at 1440px and 390px. It checks the HTTP status, runs axe (no violations),
  checks for horizontal overflow, and checks for console errors.
- **web** and **admin:** the key flows, clicked with the real mouse at the centre of each control.
  A control covered by another element therefore fails the test.

Run one project with `pnpm e2e --project=web`. The lesson's playback check runs only when the
test stream exists and the web build has `NEXT_PUBLIC_LESSON_HLS_URL`.

To use servers that are already running, set their addresses:
`WEB_URL=http://127.0.0.1:3100 ADMIN_URL=http://127.0.0.1:3101 pnpm e2e`. To serve a build
yourself, run `node scripts/serve-standalone.mjs <web|admin> [port]`.

The HTML report is in `e2e/playwright-report/`.

## CI

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on pushes to `main`,
on `v*` tags and on pull requests:

| Job    | What it does                                                                                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| checks | `pnpm install --frozen-lockfile`, Prettier, then lint, typecheck and unit tests (Turbo).                                                                                              |
| e2e    | Generates the HLS test stream (ffmpeg), builds web and admin, and runs `pnpm e2e` in Google Chrome. If it fails, the Playwright report and traces are kept as an artifact for 7 days. |
| image  | Builds the Dockerfile for `web` and `admin` with Buildx and the GitHub Actions cache, then starts each container and checks `GET /` (`scripts/smoke-test.sh`).                        |
| scan   | Scans each image with Trivy, uploads the result to code scanning, and fails on CRITICAL findings.                                                                                     |

Images are pushed only from `main` and `v*` tags, to `ghcr.io/<owner>/kubesec-web` and
`ghcr.io/<owner>/kubesec-admin`. Each image gets a `sha-<short>` tag, plus `main` or the version
tag. Pull requests build and test the images without pushing. The only credential is
`GITHUB_TOKEN`.

Dependabot ([`.github/dependabot.yml`](.github/dependabot.yml)) opens weekly, grouped minor and
patch updates for the actions, the npm (pnpm) packages and the Docker base image. Major versions
are upgraded as planned tasks. `.gitlab-ci.yml` is kept for later
self-hosting; see [docs/decisions.md](docs/decisions.md).

To lint the workflows locally, run [actionlint](https://github.com/rhysd/actionlint) from the repo
root. If `shellcheck` is installed, actionlint also checks the `run:` scripts.

## Visual comparison with the design

```sh
pnpm build
pnpm visual                                    # design package at ../kubesec-ui-design
pnpm visual --design /path/to/kubesec-ui-design-v2.1
pnpm visual --only Main,Lesson              # selected screens
```

Give `--design` as an absolute path; a relative path is read from `e2e/`. The script
screenshots every designed route at 1440×900 and 390×900 and compares each with
`design/screenshots/{desktop,mobile}/<Screen>.png`. The routes and screen names are in
`e2e/routes.json`. It writes these files to `e2e/visual-report/`:

- `report.md` and `report.json`: the height difference and the share of differing pixels;
- `side-by-side/`: the design, the app and the diff;
- `app/` and `diff/`: the separate images.

The numbers are a review aid, not a pass/fail gate. Known and agreed differences are listed in
[docs/remaining-differences.md](docs/remaining-differences.md). The reasons for them are in
[docs/decisions.md](docs/decisions.md).
