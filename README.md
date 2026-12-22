# KubeSec.uz UI

[![CI](https://github.com/Kubesec-uz/kubesec-frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Kubesec-uz/kubesec-frontend/actions/workflows/ci.yml)

The KubeSec.uz learning site (`apps/web`) and its admin (`apps/admin`), built 1:1 from the design
package `kubesec-ui-design`. The UI speaks Uzbek (Latin script, the source language), Russian and
English; the texts live in `apps/*/messages` and `docs/i18n-glossary.md` lists the terms. The design
boards `/ui` and `/dev/states` in web stay Uzbek only (D-19.45). Data and sign-in come from the
backend (`kubesec-backend`: core-api and Keycloak).

| Folder                | Package               | What it is                                               |
| --------------------- | --------------------- | -------------------------------------------------------- |
| `apps/web`            | `@kubesec/web`        | Public site and learner cabinet (Next.js)                |
| `apps/admin`          | `@kubesec/admin`      | Admin panel (Next.js)                                    |
| `apps/auth-theme`     | `@kubesec/auth-theme` | Sign-in pages and e-mails (theme of the identity server) |
| `packages/ui`         | `@kubesec/ui`         | Shared components; showcase at `/ui` in web              |
| `packages/tokens`     | `@kubesec/tokens`     | Design tokens and self-hosted fonts                      |
| `packages/api-client` | `@kubesec/api-client` | Typed client for core-api (from its OpenAPI document)    |
| `packages/auth`       | `@kubesec/auth`       | Keycloak sign-in and API access for both apps            |
| `e2e`                 | `@kubesec/e2e`        | Playwright suite and the visual comparison               |
| `docs`                | —                     | Design decisions and the remaining differences           |

## Sign-in pages

Visitors never see a page of the identity server as such: `apps/auth-theme` gives its pages and
e-mails the product's look and texts in the three languages. `/login` and `/register` of the web
app lead straight there.

```sh
pnpm --filter @kubesec/auth-theme dev         # the pages with sample data, http://localhost:3002
pnpm --filter @kubesec/auth-theme build:jar   # dist_keycloak/kubesec-auth-theme.jar (Java 17+ and Maven)
```

The stack of `kubesec-deploy` builds the JAR in a container and mounts it into the server, so
Java and Maven are needed on the machine only for `build:jar`. The backend's own compose file
runs the server without the theme (stock pages, in English).

## Requirements

- Node.js 22 (`>=22.12 <23`)
- pnpm 12 (`corepack enable`; the version is pinned in `package.json`)
- ffmpeg, only for the lesson test stream

```sh
pnpm install
```

## Run the apps

Both apps need core-api and Keycloak. There are two ways to start them:

- The whole stack in containers: `make up` in `../kubesec-deploy`. It also builds and runs these
  two apps, so use it to try the product.
- Only the backend, from `../kubesec-backend` (see its README). Use this while you work on the UI.

Then, for the UI:

```sh
cp apps/web/.env.example apps/web/.env.local
cp apps/admin/.env.example apps/admin/.env.local
pnpm dev          # web: http://localhost:3000, admin: http://localhost:3001
```

Fill in these values in the two `.env.local` files, which git ignores:

- `AUTH_SECRET`: any random string (`npx auth secret` makes one).
- `AUTH_KEYCLOAK_SECRET` (admin only): the backend's `KUBESEC_KC_ADMIN_CLIENT_SECRET`.

Use `localhost`, not `127.0.0.1`: Keycloak accepts only the addresses in the realm. The admin opens
only for users with the realm role `kubesec-admin`.

To run one app, use `pnpm --filter @kubesec/web dev` or `pnpm --filter @kubesec/admin dev`.

### The API client

The types in `packages/api-client/src/generated/` come from a copy of the backend's OpenAPI
document. After an API change, copy `../kubesec-backend/api/openapi.json` to
`packages/api-client/openapi.json`, run `pnpm --filter @kubesec/api-client generate`, and then
`pnpm typecheck`, which shows every screen that the change affects.

### Sample data

Some screens have no API yet. With `NEXT_PUBLIC_USE_MOCKS=true` they show the design's sample data;
without it they say that they are not available. The value is built into the bundle, so restart
`dev` or build again after a change.

| App | What                                                              | Waits for               |
| --- | ----------------------------------------------------------------- | ----------------------- |
| web | The exam's terminal                                               | An exam environment API |
| web | CTF: the active competition and the flag and competition counters | CTF API                 |
| web | The AI assistant card on the dashboard                            | AI assistant            |
| web | The contact form on `/about`                                      | Contact API             |

Not built at all, with and without sample data: `/classes` and `/live` in web and `/live` in admin
(not-found page), and the lists under the CTF tabs "MUSOBAQALAR" and "MENING BAYROQLARIM". The API
for live lessons exists, but without a video provider yet.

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
pnpm test           # Vitest: all packages and both apps
pnpm format:check
```

## Browser tests (Playwright)

The suite runs against production builds, which it serves on ports 3100 (web) and 3101 (admin),
so it does not clash with `dev`. It needs no backend: `e2e/api/` stands in for core-api and
Keycloak, with fixtures that are checked against the API's types.

```sh
pnpm --filter @kubesec/e2e exec playwright install chromium   # once
export NEXT_PUBLIC_USE_MOCKS=true NEXT_PUBLIC_LESSON_HLS_URL=/dev-hls/lesson.m3u8
pnpm build                                                    # after code changes
pnpm e2e
```

It has these projects (and `routes` and `billing-off`):

- **a11y:** every route at 1440px and 390px. It checks the HTTP status, runs axe (no violations),
  checks for horizontal overflow, and checks for console errors.
- **web** and **admin:** the key flows, clicked with the real mouse at the centre of each control.
  A control covered by another element therefore fails the test.
- **reduced:** every route twice. With reduced motion, the page is in its final state from the
  start. With motion on, nothing moves for longer than 5 s.
- **segmented:** the segmented tab control at 1440px and 390px: the `/dev/states` demo with short
  and long labels, and every route that uses it. It measures the label fit, padding, gap, focus
  ring and hit area, and attaches a screenshot of each control to the report.
- **labs:** the lab page and the playgrounds in every session state (start, queue, provisioning,
  terminal, checking, failed, passed, error, end), the terminal's close codes, the limits, each
  state at 1440px and 390px with axe and overflow checks, and the 5-second motion check. The
  fixture API moves sessions on timers; `POST /e2e/labs?user=<name>` moves a user's live session
  the rest of the way (`e2e/api/labs.ts`), and the tests play the terminal gateway's socket
  (`fakeTerminal` in `e2e/tests/helpers.ts`).

Run one project with `pnpm e2e --project=web`. The lesson's playback check runs only when the
test stream exists and the web build has `NEXT_PUBLIC_LESSON_HLS_URL`.

To use servers that are already running, set their addresses:
`WEB_URL=http://localhost:3100 ADMIN_URL=http://localhost:3101 pnpm e2e`. They must use the fixture
API (`e2e/stack.ts` has the environment). To serve a build
yourself, run `node scripts/serve-standalone.mjs <web|admin> [port]`.

The HTML report is in `e2e/playwright-report/`.

### Against the real stack

`e2e/stack/` checks sign-in with the real identity server, API, worker and mail catcher of
`../kubesec-deploy` (run `make up` there first; the tests start nothing):

```sh
pnpm --filter @kubesec/e2e stack
```

- a new user registers and lands signed in on the dashboard, and no page or e-mail on the way
  names the identity server;
- a user with an unconfirmed e-mail cannot start a lab, and can after following the link;
- staff are asked for a one-time code, a learner is not;
- the public sign-in hostname has no administration console, and no client accepts the password
  grant;
- the labs (on the stack's fake driver): each seed lab starts from its lesson, its terminal goes
  through terminal-gateway, a used terminal ticket is refused (4401) and so is another site's page,
  and a check run explains each check (a wrong answer included);
- the labs catalogue (`/play`, on the fake driver): the learner's numbers agree with the tracks,
  the security track links its course, a chosen track stays in the address, and a lab starts
  without a lesson, shows in the banner and on its card as "Jarayonda", and stops.

The tests read the development password and the one-time-code secret from `../kubesec-deploy/.env`
(`KUBESEC_DEPLOY_ENV` names another file) and create new accounts in that stack.

## CI

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs on pushes to `main`,
on `v*` tags and on pull requests:

| Job           | What it does                                                                                                                                                                                                                        |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| checks        | `pnpm install --frozen-lockfile`, Prettier, then lint, typecheck and unit tests (Turbo).                                                                                                                                            |
| e2e           | Generates the HLS test stream (ffmpeg), builds web and admin, and runs `pnpm e2e` in Google Chrome. If it fails, the Playwright report and traces are kept as an artifact for 7 days.                                               |
| image         | Builds the Dockerfile for `web`, `admin` and the sign-in theme image `auth-theme` with Buildx and the GitHub Actions cache, then starts each app container and checks `GET /` (`scripts/smoke-test.sh`), and the theme image's JAR. |
| scan          | Scans each image with Trivy and fails on any CRITICAL finding. The HIGH and CRITICAL findings are saved as a SARIF artifact, `trivy-<image>`, for 14 days, also when the job fails.                                                 |
| code-scanning | Uploads the SARIF reports to GitHub code scanning, only when the repository variable `CODE_SCANNING_ENABLED` is `true`.                                                                                                             |

**Repository variable**

| Variable                | Default | Effect                                                                                                                                                                                                                                                          |
| ----------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CODE_SCANNING_ENABLED` | unset   | When set to `true`, the `code-scanning` job uploads the SARIF reports to GitHub code scanning. Code scanning needs a public repository or GitHub Code Security. In a private repository without Code Security, leave the variable unset: the upload would fail. |

To set it, go to Settings → Secrets and variables → Actions → Variables, or run
`gh variable set CODE_SCANNING_ENABLED --body true`. Only the `code-scanning` job has
`security-events: write`. kubesec-backend uses the same variable and jobs.

Images are pushed only from `main` and `v*` tags, to `ghcr.io/<owner>/kubesec-web`,
`ghcr.io/<owner>/kubesec-admin` and `ghcr.io/<owner>/kubesec-auth-theme`. Each image gets the full
commit SHA as a tag (kubesec-deploy's `make up` pulls by it), a `sha-<short>` tag, plus `main` or the
version tag. Pull requests build and test the images without pushing. The only credential is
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
