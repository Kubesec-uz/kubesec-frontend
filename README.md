# KubeSec.uz UI

[![CI](https://github.com/Kubesec-uz/kubesec-frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Kubesec-uz/kubesec-frontend/actions/workflows/ci.yml)

The KubeSec.uz learning site (`apps/web`) and its admin panel (`apps/admin`), built from the design
package `kubesec-ui-design`. Data and sign-in come from the backend (`kubesec-backend`: core-api
and Keycloak); this repository holds no data of its own. The two sibling repositories are expected
next to this one: `../kubesec-backend` and `../kubesec-deploy`.

| Folder                    | Package                   | What it is                                                         |
| ------------------------- | ------------------------- | ------------------------------------------------------------------ |
| `apps/web`                | `@kubesec/web`            | Public site, learner cabinet and the teacher's area (Next.js)      |
| `apps/admin`              | `@kubesec/admin`          | Admin panel (Next.js)                                              |
| `apps/auth-theme`         | `@kubesec/auth-theme`     | Sign-in pages and e-mails (theme of the identity server)           |
| `packages/ui`             | `@kubesec/ui`             | Shared components; showcase at `/ui` in web                        |
| `packages/tokens`         | `@kubesec/tokens`         | Design tokens and self-hosted fonts                                |
| `packages/api-client`     | `@kubesec/api-client`     | Typed client for core-api (from its OpenAPI document)              |
| `packages/auth`           | `@kubesec/auth`           | Keycloak sign-in and API access for both apps                      |
| `packages/i18n`           | `@kubesec/i18n`           | The three languages, formatting, and the checks of the catalogues  |
| `packages/content-editor` | `@kubesec/content-editor` | Block editor and preview for pages, lessons and docs               |
| `packages/visual-lesson`  | `@kubesec/visual-lesson`  | Renderer and player of visual lessons, with their schema and rules |
| `packages/visual-editor`  | `@kubesec/visual-editor`  | Editor of visual lessons (admin panel and the teacher's area)      |
| `content-drafts`          | none                      | Drafts of content that wait for review (see below)                 |
| `e2e`                     | `@kubesec/e2e`            | Playwright suites, the fixture API and the visual comparison       |
| `scripts`                 | none                      | `check.sh` (all tests), `serve-standalone.mjs`, `smoke-test.sh`    |
| `docs`                    | none                      | Decisions, the i18n glossary and review lists, motion review       |

`content-drafts/visual/` holds three visual lessons as YAML, in the format of
`packages/visual-lesson/schema/visual-lesson.schema.json`. They are drafts: nothing imports or
publishes them by itself. An administrator imports a file as a draft and reviews it first. The
unit tests of `packages/visual-lesson` check them against the schema.

Why something is built the way it is, is in [docs/decisions.md](docs/decisions.md) (entries
`D-19.n`; `D-n` without the prefix is a decision of the backend repository).

## What the apps show

- **web:** the public pages (landing, courses, pricing, articles, docs, community, About, a
  standalone visual lesson at `/visual/<slug>`, a teacher's public page at `/teachers/<slug>`),
  and for signed-in users the dashboard, lessons (video, text and visual), labs and the lab
  catalogue (`/play`), exams, CTF events, classes (`/classes`), live lessons (`/live`, with the
  teacher's studio), notifications, profile and settings.
- **The teacher's area** (`/teach`, part of web): for the realm role `teacher` only; anyone else
  who is signed in sees the not-allowed view. It has a home page, the teacher's lesson texts
  (`/teach/content`: the block editor of `@kubesec/content-editor`, with "submit for review" in
  place of "publish"), the teacher's own visual lessons (`/teach/content/visual`: the editor of
  `@kubesec/visual-editor`, without publishing and import) and the form of the public page
  (`/teach/profile`).
- **admin:** users, courses and lessons, content (lesson texts, docs, pages, visual lessons, the
  review queue), exams, labs, CTF challenges and events, live lessons, payments, exports,
  translations and settings.

The roles only decide what a page shows. core-api checks the rights again on every call.

## Languages

The UI speaks Uzbek (Latin script, the source language and the fallback), Russian and English.

- The catalogues are `apps/web/messages/{uz,ru,en}.json` and `apps/admin/messages/{uz,ru,en}.json`.
  The sign-in theme has its own texts in `apps/auth-theme`.
- Every address of the web app starts with the language (`/uz/...`, `/ru/...`, `/en/...`). The
  cookie `NEXT_LOCALE` keeps the choice.
- The design boards `/ui` and `/dev/states` in web stay Uzbek only (D-19.45).
- [docs/i18n-glossary.md](docs/i18n-glossary.md) lists the product terms. Use them in every
  catalogue.

```sh
pnpm i18n:check    # fails when a catalogue lacks a key or is inconsistent; both apps
pnpm i18n:review   # writes docs/i18n-review-ru.md and docs/i18n-review-en.md for proofreading
```

Each app also runs the check before `next build`, so a missing translation fails the build. The
Russian and English texts are machine drafts until a person has proofread them from the two
review lists.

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

Use `localhost`, not `127.0.0.1`: Keycloak accepts only the addresses in the realm.

The admin opens only for a signed-in user who has the realm role named in `AUTH_ADMIN_ROLE`
(`kubesec-admin` in the example file). Anyone else is sent back to the sign-in page with a notice.
No other role opens it. When the variable is empty, every signed-in user sees the panel, and
core-api still refuses the calls.

To run one app, use `pnpm --filter @kubesec/web dev` or `pnpm --filter @kubesec/admin dev`.

### The API client

The types in `packages/api-client/src/generated/` come from a copy of the backend's OpenAPI
document. After an API change, copy `../kubesec-backend/api/openapi.json` to
`packages/api-client/openapi.json`, run `pnpm --filter @kubesec/api-client generate`, and then
`pnpm typecheck`, which shows every screen that the change affects.

### Sample data

Three places have no API yet. With `NEXT_PUBLIC_USE_MOCKS=true` they show the design's sample
data. Without it the first two are not shown and the third says that it is not available. The
value is built into the bundle, so restart `dev` or build again after a change.

| App | What                                   | Without sample data           | Waits for               |
| --- | -------------------------------------- | ----------------------------- | ----------------------- |
| web | The AI assistant card on the dashboard | Not shown                     | AI assistant            |
| web | The contact form on `/about`           | Not shown                     | Contact API             |
| web | The exam's terminal                    | Says that it is not available | An exam environment API |

The variable also opens the design board `/dev/states` in a production build (it is always open
in `dev`). The admin app does not read it. Everything else uses the API.

One part is not built: the list under the CTF tab "MENING BAYROQLARIM" says that it is not
available, with and without sample data.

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

## Tests

No test runs on GitHub on a push (D-19.53). Run them on your machine before every push:

```sh
scripts/check.sh         # Prettier, then lint, typecheck and unit tests (Turbo)
scripts/check.sh --e2e   # the same, then the browser tests: HLS stream (ffmpeg), mock build, Playwright
```

`--e2e` is the only flag. With it the script makes the HLS test stream if it is missing, builds
web and admin with sample data (this overwrites `apps/web/.next` and `apps/admin/.next`) and runs
the fixture suite. The browser tests use a quarter of the logical cores (`E2E_WORKERS=<n or n%>`
changes it): they share the machine with the web, admin and fixture API servers, and with half
the cores long admin flows ran past the 30 s test timeout. The script does not run the suite
against the real stack.

The steps one by one:

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test           # Vitest: every package and app
```

## Browser tests (Playwright)

The suite runs against production builds, which it serves on ports 3100 (web), 3101 (admin) and
3102 (web once more, without billing) and
3103 (web during the closed beta), so it does not clash with `dev`. It needs no backend: the
fixture API in `e2e/api/` stands in for core-api and Keycloak on `http://127.0.0.1:4010`, with
fixtures that are checked against the API's types. Playwright starts the four servers itself
(`e2e/stack.ts`).

```sh
pnpm --filter @kubesec/e2e exec playwright install chromium   # once
export NEXT_PUBLIC_USE_MOCKS=true NEXT_PUBLIC_LESSON_HLS_URL=/dev-hls/lesson.m3u8
pnpm build                                                    # after code changes
pnpm e2e
```

Each project is one file in `e2e/tests/` (`<project>.spec.ts`):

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
- **pages:** the editor of the About page in uz, ru and en (blocks, rich text, image upload,
  draft, preview, publish, history, restore) and the public page before and after publishing,
  with axe and overflow checks at 1440px and 390px. The fixture keeps a copy of the page per
  signed-in person, so the test signs one administrator in to both apps;
  `POST /e2e/pages?user=<name>` takes a language of that person's page away (`e2e/api/pages.ts`).
- **catalogue:** the lab catalogue `/play`.
- **ctf** and **ctf-admin:** CTF events for learners (joining, challenges, flags, the live
  scoreboard) and their making in the admin panel.
- **reading** and **docs:** the reading layout of a text lesson, and the docs pages.
- **content-lessons** and **content-docs:** the editors of lessons and docs in the admin panel,
  from a draft through review to a published revision.
- **visual** and **visual-admin:** visual lessons for readers in the three languages, and their
  editor in the admin panel.
- **teach**, **teach-content** and **teach-visual:** the teacher's area: who may open it, the home page, the class
  page, the public page and the administrator's switch that hides it; and a lesson text from a
  draft to "submit for review"; and the same for a visual lesson.
- **live-video:** a lesson's YouTube video in the studio, on the student's page and in the admin
  app: what it becomes after the lesson, hiding it, a refused stream key, and YouTube failing
  (`POST /e2e/live?user=<name>` changes a video or takes YouTube away, `e2e/api/live.ts`).
- **locale** and **leftovers:** the language switcher, the cookie and the profile's language; and
  that Russian and English pages say nothing in Uzbek.
- **routes:** every navigation link per role; any 5xx fails.
- **headers:** the security headers of a page, a 404, a redirect and an API route of both apps, and
  every route in the three languages without a violation of its Content-Security-Policy (D-19.89).
- **feedback:** the feedback dialog signed in and out, the screens without its button, and the
  messages in the admin app.
- **billing-off:** the web app without billing offers no checkout.

The routes that the route-driven projects (a11y, reduced, visual comparison) walk are in
`e2e/routes.json`; a route there can name the role to sign in with.

Run one project with `pnpm e2e --project=web`. The lesson's playback check runs only when the
test stream exists and the web build has `NEXT_PUBLIC_LESSON_HLS_URL`.

To use servers that are already running, set their addresses:
`WEB_URL=http://localhost:3100 ADMIN_URL=http://localhost:3101 pnpm e2e`
(`WEB_NO_BILLING_URL` and `WEB_BETA_URL` do the same for the other two). They must use the fixture API
(`e2e/stack.ts` has the environment). To serve a build yourself, run
`node scripts/serve-standalone.mjs <web|admin> [port]`; `pnpm --filter @kubesec/e2e api` starts
the fixture API alone.

The HTML report is in `e2e/playwright-report/`.

### Against the real stack

`e2e/stack/` checks the product with the real identity server, API, worker and mail catcher of
`../kubesec-deploy` (run `make up` there first; the tests start nothing and run one at a time):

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
  without a lesson, shows in the banner and on its card as "Jarayonda", and stops;
- step 20 in uz, ru and en (`step20.spec.ts`): the pricing notice, the About page from the admin
  editor to the site (an image in the object store, publishing, history), who gets 403 from the
  admin routes, and a CTF event from its making to the monitor (flags, limits, the live
  scoreboard, the freeze, an instance challenge on the fake driver);
- step 21 in uz, ru and en (`step21.spec.ts`): the imported lesson drafts in the admin editor, a
  course, a docs page and visual lessons from writing to reading, the teacher's area with review,
  and what a learner may not open; it needs the drafts of kubesec-backend's `content/` imported;
- the three languages (`languages.spec.ts`, `sign-in-languages.spec.ts`): a learner and an
  administrator use the site in Russian and English, and the sign-in pages and e-mails follow;
- classes, live lessons (on the stack's fake live provider) and the community screens
  (`classroom-live.spec.ts`, `community.spec.ts`, `admin-teachers.spec.ts`), and the return from
  the YouTube consent (`youtube-return.spec.ts`).

The suite creates new accounts in that stack. It reads these variables:

| Variable                 | What it is                                                                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `KUBESEC_DEPLOY_ENV`     | The stack's settings file. Default `../kubesec-deploy/.env`. The addresses, the development password and the one-time-code secret come from it. |
| `KUBESEC_STACK_PSQL`     | A command that takes SQL on stdin, run in `../kubesec-deploy`. Without it the step 20 checks that read the database and step 21 are skipped.    |
| `KUBESEC_CONTENT_DIR`    | kubesec-backend's `content/` directory, whose files step 21 compares and imports. Default `../kubesec-backend/content`.                         |
| `KUBESEC_LABS_DRIVER`    | `real` when the stack runs a real lab cluster: `labs-real.spec.ts` runs in place of the fake-driver lab tests.                                  |
| `KUBESEC_LAB_KUBECONFIG` | With `real`: the lab cluster's admin kubeconfig, for `kubectl` (on `PATH`).                                                                     |

The database checks of step 20 are a learner's own flag, KUBE points, the audit log, and that no
flag is stored in plain. An example of `KUBESEC_STACK_PSQL`:
`docker compose exec -T postgres psql -q -U kubesec -d kubesec -At -F '|' -f -`.

## CI

GitHub builds the images and runs no test: the organisation's Actions minutes ran out on
2026-12-23 (D-19.53). The tests run on a developer's machine (see "Tests").

`.github/workflows/ci.yml` has one job, **image**, on pushes to `main` and on `v*` tags, once for
`web`, `admin` and the sign-in theme image `auth-theme`. It builds the Dockerfile with Buildx and
the GitHub Actions cache, starts each app container and checks `GET /` (`scripts/smoke-test.sh`),
or the theme image's JAR, fails on any CRITICAL Trivy finding, and pushes the image to GHCR. A
push that changes only Markdown, `docs/`, `e2e/`, the unit tests or `tests.yml` builds no image;
a tag always builds. Pull requests start nothing.

`.github/workflows/tests.yml` holds the test jobs (checks, e2e, auth-theme). It runs only by hand:
Actions → Tests → Run workflow. If e2e fails there, the Playwright report and traces are kept as
an artifact for 7 days.

Images are pushed only from `main` and `v*` tags, to `ghcr.io/<owner>/kubesec-web`,
`ghcr.io/<owner>/kubesec-admin` and `ghcr.io/<owner>/kubesec-auth-theme`. Each image gets the full
commit SHA as a tag (kubesec-deploy's `make up` pulls by it), a `sha-<short>` tag, plus `main` or the
version tag. The only credential is `GITHUB_TOKEN`.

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
