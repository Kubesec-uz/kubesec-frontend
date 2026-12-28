# Design decisions and known differences

This file lists where the build intentionally differs from `design/`, and why.
Phase 5 (visual check) reports against this list.

## Agreed consistency changes

| Area            | Design                                    | Implementation                                                                                                                                                                                                     |
| --------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Public header   | Varies by page (width, background, links) | One header everywhere: 1240px, `rgba(7,9,15,.9)`, links to `/play` and `/ctf`. Signed-out visitors go to `/login`.                                                                                                 |
| Public footer   | Only on Main                              | The Main footer on all public pages, including Courses, CourseDetail and ArticleDetail. Checkout and 404 have no footer.                                                                                           |
| Outline buttons | Several styles                            | One style: pill radius (999px), `#3A4458` border. Inputs keep a 10px radius. Lab solid buttons keep 10px (`shape="rounded"`).                                                                                      |
| Avatar          | Grey and blue variants                    | One component, sizes kept per place. Initials use the blue style (`#2563EB`, white text) everywhere. Placeholder discs with no initials (author slots) keep `#1E3A8A`.                                             |
| Textarea radius | 12px in two places                        | 10px, like inputs                                                                                                                                                                                                  |
| Level glyphs    | Dashboard always shows `▮▮▯`              | Glyphs are computed from the level (`▮▯▯`, `▮▮▯`, `▮▮▮`)                                                                                                                                                           |
| Logo ".uz"      | Blue on Auth only, green elsewhere        | Green (v2.4 Logo board, D-17.1): `#10D47A` on dark (every screen), `#078A57` on light (`surface="light"`, the white e-mails of D-18.2). Replaces "blue everywhere". The Auth mark stays at 32 × 36 (`size="2xl"`). |

## Box sizing

The design sets no `box-sizing`, so its `div`, `span`, `label`, `a` and text `input` elements are
content-box: padding and border add to a stated width, max-width, flex-basis or height. Buttons
(and button-like inputs) are border-box in browsers. The build uses border-box and matches the
rendered sizes:

- Page containers use `box-content`, e.g. `max-width: 1200px; padding: 0 24px` is 1200px of content.
- Components state outer sizes: text inputs 50px (lg) / 48px (md), search fields 46px, filter
  boxes 19/21px, code boxes 54×62, module ring 40px, catalog cover 178px, choice cards from 238px,
  dialog 498px.
- Buttons with hand-set padding subtract their 1px (transparent) border.

## Mobile (the design has no media queries)

- **AppHeader (design v2):** six items. When they do not fit, the pill nav scrolls sideways and
  the active item is scrolled into view. This replaces the Phase 1 drawer.
- **Admin sidebar:** a top bar with a left drawer below 1024px.
- **Lesson:** the video player comes first (agreed). The poster title is 24px.
- **Lab terminal:** at least 640px tall, so the opening transcript fits at 390px, where xterm
  hard-wraps it.
- **Full-width nav tab strips** (dashboard, CTF, profile): scroll sideways below 768px instead of overflowing the page.
- **Touch targets:** the visual size is kept; the hit area grows to 44×44 (`touch-target` utility).

## Added (not drawn in the design)

These are built from the tokens:

- Dropdown menu panels, tooltips and drawers.
- Primary and ghost button variants. They appear on `/ui` only.
- A danger-solid button, for confirming destructive actions.
- EmptyState. Its default title "Hech narsa topilmadi" is new copy (approved); pages may pass their own title and description. The action "Filtrlarni tozalash" comes from Courses.
- Dropdown contents. Only the agreed items are used:
  - O'rganish: Kurslar, O'quv yo'llari, Darsliklar, Maqolalar
  - Amaliyot: Lab muhitlari, Serverlarim
  - CTF: Reyting, Musobaqalar
  - Kurslarim: Kurslarim, O'quv yo'llari, Lablar
  - Months: Yanvar … Dekabr. Years: 2025, 2026.
  - Mashhurlari: Mashhurlari, Yangilari, A–Z

  Dropdowns with no agreed content open no menu.

## Accessibility additions

- **Text links inside paragraphs are underlined** (Docs callout). In the design they differ from the
  text by colour alone (1.78:1); WCAG 1.4.1 needs a second cue.
- **Placeholder text is `#9CA3AF`**, above 4.5:1 on the input backgrounds. The design shows the
  browser default, which is dimmer.
- **Names for screen readers only** (not visible): "Teglar" (article tag chips), "Hamjamiyat"
  (community tabs), "Kod raqami 1/6 …" (code boxes), "Sahifa yoʻli" (breadcrumbs).
- Decorative glyphs (stars, ✓ discs, ▶ previews, terminal teasers) are hidden from screen readers.

## Tokens

- `packages/tokens/src/design-tokens.json` is the design's `tokens.json`, unchanged.
- Values the design uses but does not name are in `extensions.json`. That file only adds keys.
- `generated/theme.css` is built from both files (`pnpm --filter @kubesec/tokens generate`).

## Copy

- **Message files:** Uzbek oʻ/gʻ use U+02BB (ʻ), and the tutuq belgisi uses U+02BC (ʼ). `scripts/normalize-uz.mjs` does this, with a loanword list for words such as Proʼga and Falcoʼni. Tests check the message files and `lib/mock`.
- **Other text:** placeholders (`[N]`, `[NARX]`, `[SANA]`, …) and all other text stay verbatim.

## Fonts

Known differences for Phase 5 (accepted):

- JetBrains Mono has no ʻ (U+02BB) glyph, so monospace text falls back for that one character.
- Space Grotesk has no Cyrillic, so Russian headings use the system sans-serif font.

Details:

- **Families:** Inter 400–700, JetBrains Mono 400–700 and Space Grotesk 500–700. They are self-hosted from `packages/tokens/fonts`.
- **Added beyond the design's bundled fonts:** Inter 700 and JetBrains Mono 600/700, so bold text is real rather than synthesized.
- **Cyrillic:** Inter and JetBrains Mono have Cyrillic subsets, loaded only when needed through `unicode-range`.

## Design gaps

- **O'quv yo'llari** (`/courses?view=paths`): design gap — Paths screen pending. The Courses page
  accepts the `view` parameter and renders its normal layout.
- **Admin `/exams` list** (Phase 4): design gap — list composed from existing patterns. Same header,
  filters row and DataTable as AdminCourses; columns only from the AdminExams builder (title,
  course, question count, pass mark, status) with placeholder values; rows link to `/exams/[id]`.
- **One designed detail page per type.** Other entries link to their own route and return 404:
  - CourseDetail: only POD-210 "Pod Security Standards".
  - Docs: only "Pod nima?". `/docs` opens it.
  - ArticleDetail: only the featured article.
- **Home course cards** without a catalog course (career, paths, cert tabs, "Runtime himoya va
  Falco") link to `/courses`.
- **Links into Phase 3 routes:** "Labni sinash" and the Docs callout →
  `/learn/pod-security-standards/lab/pod-security-03`; "Kursga yozilish" →
  `/learn/pod-security-standards/privileged-baseline-restricted`.
- **Pricing buttons (approved):** Bepul → `/register`, Pro → `/checkout`, Jamoa "Bogʻlanish" →
  `/about`. The design links all three to Auth, and nothing links to Checkout.
- **Link targets with no dedicated screen (approved):** Footer "Lablar" → `/play`, "Imtihonlar" →
  `/learn`, "CTF reyting" → `/ctf`. Header "Kompaniyalar uchun" → `/about`.
- **Header section on Community:** "CTF" is highlighted, as drawn.
- **Signed-in header:** the avatar shows only with a session. Screenshots are taken signed out.
- **Courses filters:** level and search filter the list. Plan, track and certificate have no course
  data, so they toggle without filtering until the API provides it. The count stays "[N]". "Tarif"
  is single-select (radio), matching its round boxes; the other groups are multi-select.
- **Checkout summary** follows the selected period: "Pro · oylik" (designed) or "Pro · yillik"
  (derived from "Yillik").
- **Real contact values pending:** the community Telegram URL (the design's `#`) and the About
  contact email and Telegram (`[EMAIL]`, `[TELEGRAM]`).
- **Community:** forum threads are not links (no forum screen).
- **Auth** (replaces the earlier forms): the Auth design is the theme of the identity server,
  `apps/auth-theme` (see "Sign-in pages" below). `/login` and `/register` open it at once through
  `/auth/start`; they render only an error that came back. `/forgot-password` redirects to the
  themed reset page. `/verify` is "check your e-mail" with a resend button.

## Learner app (Phase 3)

> Layout and copy below still hold. What it says about data, forms, `#` links and sign-in is the
> mock version: [The real API](#the-real-api) replaces it.

- **Design v2:** the 17 changed sources differ only in the header nav or the admin sidebar. The v2
  `site/` export and screenshots drew some lists empty (for example the Dashboard tabs, cards and
  heatmap). This is fixed in v2.1 (see Phase 5).
- **`/classes` and `/live`** are built in step 12 (see "Step 12"); they were the not-found page until then.
- **Sign-in:** with Keycloak configured, cabinet pages need a session; signed-out visitors go to
  `/login`. Without Keycloak (local stub), the design's placeholder learner (`[ISM]`, "JA") is shown.
- **Dashboard:** course cards open the lesson (Pod Security Standards) or the course page. The
  month and year selectors change the label only. The tabs are links: Kurslarim → `/learn`, Barcha
  kurslar → `/courses`, O'quv yo'llari → `/courses?view=paths`.
- **Lesson:** "Muammo haqida xabar berish" → `/about#contact`. "Keyingi" opens the next practical
  item (lab or test) and "Oldingi" the previous video, as drawn. The stream comes from
  `NEXT_PUBLIC_LESSON_HLS_URL`; when it is empty, the player shows the drawn static state. The
  progress bar has no click-to-seek, because that cannot be done with a keyboard.
- **Lab:** the terminal uses the mock socket and opens on the design's transcript. "Tekshirish"
  marks the lab as passed (mock). "Qayta boshlash" resets the task and opens a fresh shell.
  "Labni to'xtatish" asks first, then returns to `/learn`. "Keyingi lab →" → `/courses`.
  **Agent-authored content:** the `privileged-pod.yaml` tab is not in the design. The agent wrote
  it as a minimal manifest that matches the drawn error (pod "debug", `privileged: true`).
  Approved with two changes: the image is pinned (`busybox:1.37.0`), and the container runs
  `sleep 3600` so it would not exit at once if the pod were ever admitted.
- **Exam:** the design draws only question 3; the other nine are `[SAVOL]` / `[JAVOB]`
  placeholders, and the Maslahat tab shows `[MASLAHAT]`. "Javobni tasdiqlash" records the choice
  and moves to the next unanswered question; with nothing chosen, it moves focus to the choices.
  "+" opens more terminals. "Yakunlash" asks first, then opens the result page. Both test items in
  the course ("Modul testi", "Yakuniy imtihon") open this exam.
- **Exam result:** "Sertifikatni ko'rish" → `/profile/certificates`, "Kursga qaytish" →
  `/courses/[course]`. Its answer list does not match the exam's question 3; both are kept as drawn.
- **Playgrounds:** every "start" link opens the one lab screen (the design links them all to
  Lab). "ARENAGA KIRISH" → `/ctf`, "+ YANGI MUHIT SO'RASH" → `/community`. Type and search filter
  the list. "Yangilari" keeps the design's order until environments have a date. The three pages
  are drawn as designed; pages 2 and 3 show the empty state. The cluster size choice does not change
  the target.
- **`/play/servers`** (menu "Serverlarim", strip "SERVERLARIM") has no screen: it shows the
  Playgrounds hero and strip over the empty state.
- **CTF:** the tabs work in the page; `/ctf/competitions` opens on "MUSOBAQALAR". "MUSOBAQALAR" and
  "MENING BAYROQLARIM" show the empty state. The period switch changes nothing yet. "ARENAGA
  KIRISH" opens the lab, as drawn. Podium names wrap at 390px, where the design's names overflow.
- **Profile:** the tabs work in the page. GitHub, PDF and Ulashish links are `#` until accounts and
  certificates come from the API.
- **Certificates:** "Havolani nusxalash" copies `kubesec.uz/verify/[SERT-ID]`.
- **Settings:** Parol and 2FA open the themed pages of the identity server (`kc_action`) and come
  back to `/settings`. "Faol sessiyalar" is left out: it needs the account console, which is not
  offered, and the API has no session list for learners. "Tarifni o'zgartirish" → `/pricing`.
  "Saqlash" and the delete confirmation post to no-op actions. The switches keep their state on
  the page only.
- **Notifications:** "Hammasini o'qilgan deb belgilash" marks the rows read on the page and is then
  disabled. The `[N]` count stays as drawn.
- **Glyph fallback:** next/font's size-adjusted Arial fallback is off. Glyphs the fonts lack
  (→ ✓ ▾ ●) now come from `system-ui`, as in the design. The cost is a small layout shift while
  the fonts load.
- **Pagination:** only the current page has the 34px ring. The Phase 1 component drew a ring box
  for every page.
- **New copy** (not in the design): the confirmation dialogs (stop lab, finish exam, delete
  account), "Havola nusxalandi", and screen-reader names (tab lists, terminals, podium, timer).

## Admin app (Phase 4)

> Layout and copy below still hold. What it says about data, forms, `#` links and sign-in is the
> mock version: [The real API](#the-real-api) replaces it.

- **Shell:** the sidebar is 269px wide (240px content-box + 14px padding + 1px border), as drawn;
  Phase 1 had 240px. "Jonli darslar" (`/live`, design v2) is built in step 12. The admin 404 uses the site's NotFound copy and terminal.
- **Design artifact not reproduced:** in AdminCourseEditor (Kurs ma'lumotlari), AdminExams (Savol
  matni) and AdminContent (Muharrir) the form labels keep `flex: 1 1 220px` inside a column, so
  each field grows to 220px tall with empty space under it. Here the fields take their own height.
  The editor's status pill is centred, not stretched to the button height.
- **Sign-in:** Auth.js with Keycloak (stub), like the web app. Without Keycloak the design's
  placeholder admin is shown. With Keycloak every page needs a session; signed-out visitors go to
  `/signin`, which redirects to Keycloak (there is no admin sign-in screen). When
  `AUTH_ADMIN_ROLE` is set (agreed: `kubesec-admin`), the user needs that realm role; otherwise a
  no-access notice is shown (new copy). The role is read from `realm_access.roles` in the access
  token, where Keycloak's default "roles" client scope puts realm roles. **To verify** with a
  decoded token once Keycloak is set up. The sidebar role label stays
  "Super admin" until roles come from the API.
- **Overview:** the chart bars keep the drawn heights; the design labels the chart as a sample.
  "Hisobot yuklab olish" is `#`.
- **Users:** search (name, email) and the pills (Barchasi, Pro, Bepul, Bloklangan) filter the
  list on the page. "•••" opens a menu with "Bloklash" / "Blokdan chiqarish" (new copy), which
  changes the status on the page. "Eksport (CSV)" and "+ Foydalanuvchi qo'shish" are `#`. The
  pager buttons are inactive until users come from the API.
- **Courses:** each title opens `/courses/[id]`; only POD-210 has an editor, the others are not
  found (one designed detail page per type). "+ Yangi kurs" opens the POD-210 editor, as the
  design links it.
- **Course editor:** "Saqlash" posts the form to a no-op action. "Oldindan ko'rish" opens the
  public course page (`KUBESEC_WEB_URL`, read at run time since D-18.1; `#` when empty). "+ dars"
  and "+ Modul qo'shish" are `#`; the "⋮⋮" handles are decorative (no reordering yet).
- **Labs:** "To'xtatish" asks first (new copy), then removes the session from the page.
  "+ Yangi lab shabloni" is `#`.
- **Exams list (`/exams`):** design gap (agreed). Header and table as AdminCourses, status pills
  as AdminUsers (links, `?status=`). Rows: the POD-210 final exam and two `[IMTIHON]`
  placeholders. "+ Yangi imtihon" opens the POD-210 builder.
- **Exam builder:** the correct answer is a radio choice; the green border and "To'g'ri javob"
  follow it. "Oldindan ko'rish" opens the learner exam on the public site. "+ Variant" and
  "+ Yangi savol" are `#`. "Saqlash" posts to a no-op action.
- **Articles:** "+ Yangi maqola" jumps to the editor. The toolbar inserts Markdown into the text
  field. The title and text are drawn as values; here they are placeholders in the same colour.
  Both buttons post to no-op actions.
- **Payments:** "Eksport (CSV)" is `#`.
- **Settings:** the fields and switches are one form; "Saqlash" posts it to a no-op action. The
  role "•••" buttons are inactive (no actions in the design).
- **Outline buttons** are 12/22 + border as drawn (the Phase 1 pager used a 2px smaller size).
  Table status pills do not grow rows (44px, as drawn).
- **Glyphs:** "⋮⋮" comes from `system-ui`, as in the design; its width depends on the OS font.
- **New copy:** "Bloklash", "Blokdan chiqarish", the stop-session dialog, the no-access notice,
  and screen-reader names (row menus, filters, toolbar "Qalin" / "Kursiv", load bars).

## Phase 5 (visual check)

The full list of differences is in [remaining-differences.md](remaining-differences.md).

- **Visual comparison:** `pnpm visual` (`e2e/visual/compare.mjs`) screenshots every designed route
  at 1440×900 and 390×900, the viewports of the design renders. It scrolls through the page first,
  because xterm draws only while it is on screen. The script writes the screenshots, diff images
  and a report to `e2e/visual-report/` (git-ignored). The percentage is a review aid, not a gate:
  a section that moves 1px marks everything under it as different.
- **Home "Jamoalar" table:** built like the design, as flex rows (2:1:2, widths from the content)
  with ARIA table roles (`table`, `row`, `columnheader`, `cell`). A `<table>` element cannot
  reproduce that layout at 390px.
- **Module chevron:** uses the browser's button font (13.333px Arial), as the design's buttons do.
- **Exam terminal height (approved):** at 390px the terminal panel is at least 480px tall. The
  design's panel is as tall as its text (232px). A usable terminal on mobile matters more than the
  drawn height; this is the same decision as the Lab terminal.
- **Lab header at 390px (approved):** the status and the two buttons keep one-line labels and wrap
  to a second row (+56px). The design squeezes the buttons into two-line labels. One-line labels
  are easier to read and keep the 44px targets.
- **Design package v2.1:** prepared from the v2 package, as agreed. In `design/site/*.html` only,
  `<sc-for` / `</sc-for>` became `<template data-scfor` / `</template>` and `<sc-if` / `</sc-if>`
  became `<template data-scif` / `</template>`. `design/source` keeps the original syntax. The
  runtime (`assets/runtime.js`) already expands these templates. Then the Dashboard, Leaderboard,
  Playgrounds, Profile and Settings screenshots were rendered again from `design/site`, full page,
  at 1440×900 and 390×900. Their lists, tabs and heatmaps are now drawn, so the v1 renders are no
  longer needed. This is the single design copy.

## The real API

Both apps read and change data through `packages/api-client`, whose types are generated from the
backend's OpenAPI document. The screens below differ from the design because the API has no data
for a part of them, or has data that the design does not draw.

### Both apps

- **Data:** Server Components load it and Server Actions change it. The browser never calls
  core-api and never gets an access token.
- **Sign-in:** Auth.js with Keycloak, authorization code with PKCE. `kubesec-web` is a public
  client, `kubesec-admin` a confidential one. The tokens are in an encrypted, http-only session
  cookie. `proxy.ts` refreshes them and writes the cookie only then: otherwise a prefetch that
  ends after a sign-out would bring the session back.
- **No local stub any more:** without Keycloak the public pages work, and the sign-in page says
  that sign-in is not set up.
- **`NEXT_PUBLIC_USE_MOCKS=true`** shows sample data on screens whose API does not exist. Without
  it those screens say that they are not available. The list is in the [README](../README.md).
- **Errors:** each app has one set of messages for the API's error codes. The admin also shows the
  API's own explanation (English), because staff can act on it.

### Web

- **Forms that the API does not have** are not shown: contact (About), promo code and card payment
  (Checkout). "Hisobni o'chirish" (Settings) asks to contact us, because there is no endpoint.
- **Quiz lessons, the exam's start screen, `/checkout/[order]`, `/settings/payments` and
  `/verify/[code]`** are not in the design. They are built from its cards, tables and buttons.
- **Exam:** only a confirmed answer counts. The finish dialog says how many questions have none.
- **Labs** are reported by the learner and stay unverified until the server can check them. They
  give no points yet, and the page says so.

### Admin

- **Not in the design, built from its panels and tables:** sign-in, new user, user detail, new
  course, new lesson, the lesson editors, new exam, payment detail, exports.
- **Overview:** no report download and no growth percentages. The labs' tile shows "—".
- **Users:** the filters are links and the search is a form, so a filtered list has an address.
  "Jamoa" and "Taklif yuborilgan" are added. Lists page forwards only, because the API has cursors.
- **Course editor:** the structure is saved at once, the details with "Saqlash". The design's price
  field is the plan: courses have no price of their own. "⋮⋮" opens a menu (move, rename, delete),
  so everything works with the keyboard and on a phone. Since part 11.5 the handle also drags
  modules and lessons (see "Motion", admin). Nothing can be deleted from a published course.
- **Exam builder:** every question has its own panel and its own save button. Questions cannot be
  added to or deleted from a published exam.
- **Article and lesson texts** are a small Markdown dialect that matches the API's blocks one to
  one (`apps/admin/lib/blocks.ts`). The toolbar has only what can be saved: no bold, italic,
  images or lists. Scheduled times are Tashkent time.
- **Payments:** Payme and Click only; the design also names Uzcard and Humo.
- **Settings** are read-only, because they come from the server's environment. The audit log takes
  the place of the design's table of roles. Roles are given on a user's page.
- **No screens yet** for two endpoints: revoking a certificate, and hiding a comment or thread.

## Infrastructure

- **Docker image:** not built locally (no Docker daemon). The GitHub Actions image job builds and
  smoke-tests it in every run. The Node image is a literal `FROM` line, so Dependabot can update
  it. GitLab's `--build-arg NODE_IMAGE` still overrides it, because the ARG's default names that
  stage.
- **Two CI definitions:** GitHub is the source of truth. `.github/workflows/ci.yml` is the CI that
  gates changes. It runs the checks and the Playwright suite, pushes the images to GHCR, and scans
  them with Trivy. `.gitlab-ci.yml` stays unchanged for later self-hosting on GitLab, with its own
  registry. It is not maintained in step: when the project moves, bring it up to the GitHub
  workflow first (e2e, smoke test, scan).
- **GitHub Actions security:** every action is pinned to a full commit SHA with its version in a
  comment, and Dependabot updates both weekly. The only credential is `GITHUB_TOKEN`. The default
  permission is `contents: read`; only the image job has `packages: write`, and the scan job has
  `security-events: write` to upload SARIF. Images are pushed only from `main` and `v*` tags, never
  from pull requests, and fork pull requests get a read-only token. `run:` scripts read workflow
  values through `env`, not through inline `${{ }}`.
- **Dependabot: minor and patch only.** Every ecosystem (npm, Docker, GitHub Actions) ignores
  semver-major updates (`version-update:semver-major` for `*`). Minor and patch updates are grouped
  per ecosystem. Major upgrades, such as Node, TypeScript or ESLint, are planned as separate tasks,
  because they usually need code or config changes and a full visual and e2e recheck.
- **e2e browser in CI:** Google Chrome (`PLAYWRIGHT_CHANNEL=chrome`). Playwright's Chromium on Linux
  has no H.264/AAC, which the lesson's test stream uses. Locally the bundled Chromium is the
  default; macOS Chromium plays the stream.
- **Image scan:** Trivy fails the job on any CRITICAL finding. The HIGH and CRITICAL findings are
  kept as a SARIF artifact, and they go to code scanning only when `CODE_SCANNING_ENABLED` is
  `true` (D-18.5). Unfixed vulnerabilities are not ignored.
- **Lesson test stream (dev only):** `pnpm --filter @kubesec/web dev:hls` (needs ffmpeg) writes a
  30 s VOD stream to `apps/web/public/dev-hls/`: testsrc2 video and a 440 Hz tone, H.264/AAC in
  fMP4 segments. `.env.example` points `NEXT_PUBLIC_LESSON_HLS_URL` at `/dev-hls/lesson.m3u8`. No
  external URL is used. The folder is git-ignored and in `.dockerignore`, and the image copies only
  `.next/standalone` and `.next/static`. The segments are `.m4s`, not `.ts`: `next build`
  type-checks `.ts` files, and `public/` is excluded from `tsconfig.json`. Plays in Chrome, and
  in Chromium on macOS.

## Sign-in pages: the identity server is not shown (step 10)

- **One form, in the product's look.** `apps/auth-theme` is a Keycloakify theme (login, register,
  forgot password, "check your e-mail", new password, one-time code, errors, sign-out) and a plain
  FreeMarker e-mail theme (confirm e-mail, reset password, invitation), all in Uzbek, without the
  server's name or logo. `pnpm --filter @kubesec/auth-theme build:jar` writes
  `apps/auth-theme/dist_keycloak/kubesec-auth-theme.jar` (needs Java and Maven); the Dockerfile
  target `auth-theme` and the CI job `auth-theme` build the same file. A unit test checks that
  every message has an Uzbek text and that none names the server.
- **What still shows it:** the address bar (`auth.<domain>/realms/kubesec/…`) and the page source
  (the library's own script and class names). No visible text, title or e-mail does.
- **The design's 6-digit code screen** is "check your e-mail": the server confirms by link.
- **As on the board** (agreed 2026-12-18): the password fields of login and register show
  "••••••••". The wordmark's ".uz" was `#60A5FA` here and everywhere else until 2026-12-21; since
  then it is the v2.4 Logo board's green (D-17.1 and the table at the top).
- **Telegram** is hidden; the GitHub button appears when the realm has a provider `github`.
- **`/auth/start`** (a route handler) starts Authorization Code with PKCE; the password grant is
  not used anywhere. It answers the router's own requests (prefetch, client-side navigation)
  with 204, so only a real page load starts a sign-in. Modes: `login`, `register`
  (`prompt=create`), `github` (`kc_idp_hint`), `password` and `two-factor` (`kc_action`).
- **Where the user lands:** the page that asked for the sign-in (`callbackUrl`), else the page of
  this site they came from (`Referer`, same host only), else `/learn`. The landing page and the
  auth screens do not count as "came from": a new learner who registers from `/` opens the
  dashboard. To change: `returnPath` in `apps/web/lib/sign-in.ts`.
- **Right after every sign-in** the web app asks core-api for `/api/v1/me`. core-api creates a new
  learner's profile, and sends the "confirm your e-mail" message, at their first authenticated
  request to any endpoint; this call only makes it happen at once (backend D-67, D-68).
- **Labs need a confirmed e-mail.** The lab page shows "Laboratoriyani boshlash uchun emailingizni
  tasdiqlang" with "Xatni qayta yuborish" (`POST /api/v1/me/email-verification`) when the API
  answers `email-unverified`. Everything else works unconfirmed.
- **Browser tests** name their user to the fixture identity server with a cookie (`e2e_user`):
  the browser reaches that server through redirects, which Playwright's `page.route` does not see.

## Motion (step 11)

The design package draws no motion. The hero reference (`kubesec-hero-motion`, its timing table)
is the spec for the landing page; the v2.2 state boards (FormStates, Toasts, Menus, modals,
LabStates, SystemStates, MobileOverlays) define what the states look like. Motion never changes
layout, colours or text. Measurements before and after: [motion/README.md](motion/README.md).

### Rules as built

- **Only `transform` and `opacity` move.** Shadows never animate: a hovered card shows a layer
  with the raised shadow whose opacity changes (`lift`). Colour changes on hover (border, text)
  keep their short colour transition; they move nothing.
- **Nothing waits for JavaScript to become visible.** Entrances that start with the page are CSS
  animations from the first paint (no hydration gate). Content below the window is hidden only by
  `<Reveal>`, after hydration and only while it is still off screen, so nothing that was seen
  disappears and nothing flashes. The 1.2 s entrance limit holds everywhere except the landing
  hero, which follows its reference's sequence (in 4.5 s since "the landing hero in 4.5 s").
- **Reduced motion:** every animation has its reduced variant next to it in
  `packages/ui/src/motion.css`: the final state, or a fade of at most 120 ms for overlays.
  Loops (float, blink, pulse, shimmer) stop; spinners turn slowly; the typing terminal shows its
  finished text. The browser suite runs with reduced motion (as before), so screenshots and
  axe see final states.
- **Tokens** (`packages/tokens/src/motion.json`): durations fast 120 ms, base 200 ms, slow 320 ms,
  entrance 1.2 s; curves standard `(0.2, 0, 0, 1)`, enter `(0.2, 0.8, 0.2, 1)` (the reference's),
  exit `(0.4, 0, 1, 1)`; stagger 60 ms. Shadow levels from the design: resting
  `0 1px 2px /.3`, raised `0 12px 32px /.45` (Toasts board), floating `0 24px 64px /.55`
  (modals). Menus (`0 16px 40px /.5` on the Menus board) use raised.

### Library: none added

Evaluated for exit animations, layout and drag (2026-12-18, npm): `motion` 15.0.3 (layout and drag
features ≈ 30 KB gzip per app, i.e. about 60 KB for web and admin, over the 40 KB budget) and
dnd-kit (`@dnd-kit/core` 6.3.1, last release 2024-12; `@dnd-kit/react` 0.5.4, not 1.0 yet). Built
without a library instead:

- **Exit animations:** Radix waits for the exit animation of its dialogs, menus, tooltips,
  accordions and toasts (`data-state="closed"`). `<Presence>` gives the same to any element; it is
  Radix's own Presence from the `radix-ui/internal` entry (already in both bundles). That entry is
  internal: on a radix-ui upgrade, check `Presence` still exists (the unit test covers it).
- **Layout:** `useFlip` (FLIP with the Web Animations API, transforms only) for accordions,
  filtered results, rank changes and reordering.
- **Drag:** the admin's module and lesson lists reorder with pointer and keyboard in a small
  component of their own (see the admin part below).

How to reverse: the primitives are the only places that animate layout or exits; swapping their
insides for a library does not touch the pages.

### Primitives (`@kubesec/ui`, `src/motion`)

- `<Reveal>`: once, on scroll (one shared IntersectionObserver; threshold 0 with a margin, so very
  tall sections are revealed too).
- `<Stagger>`: children 60 ms apart, at most 11 steps (the last one starts at 660 ms). CSS only,
  usable in server components; `when="visible"` waits for scrolling.
- `<CountUp>`: the server renders the final number. A number on screen at load stays; one below
  the window keeps its value until it is about to scroll in (screen readers that read ahead hear
  the real number), then counts; one that appears after a client-side navigation counts from 0.
  Same grouping as `formatNumber` ("12 400"), decimal comma.
- `<TypeLines>`: the whole text is in the HTML from the start and each character fades in at its
  time, so long commands wrap like the static terminal (a sliding cover would clip them at 390px,
  as the reference does). Screen readers get each command as one text.
- `<Skeleton>`, `<SkeletonGroup>`: the SystemStates band `#11151F → #1C2230 → #11151F` moving across;
  a loading area appears only after 300 ms, as the board says.
- `<Presence>`, `useFlip`, `useReducedMotion`, `useHydrated`.

### Component states (part 11.2)

- **Buttons follow the FormStates board.** Gradient: hover brightness 1.12 plus the 4px blue ring
  (`glow`, an opacity layer), pressed brightness 0.9, disabled `#1C2230` on `#6B7280`. Outline:
  hover card background and blue border, pressed `#1C2230`, disabled at 45 %. Danger solid: hover
  `#EF4444`, pressed `#B91C1C` (two colours added to `extensions.json`). Every button scales to
  0.98 while pressed (not with reduced motion). This changes the disabled look of gradient and
  danger buttons from "faded" to the board's grey; how to reverse: the `disabled:` classes in
  `button.tsx`.
- **`loading` on `<Button>`:** a spinner, `aria-busy`, and `aria-disabled` instead of `disabled`,
  so focus stays on the button; clicks and Enter in the form do nothing until it ends. The width
  never changes: both labels sit in one grid cell. A visible loading text ("Ochilmoqda…") is used
  only on full-width buttons (enrol, checkout, auth); elsewhere the spinner replaces the label,
  because a longer loading text would make the idle button wider than the design. The texts that
  no button shows any more (`exam.intro.starting`, `exam.submitting`, `quiz.checking`) were
  removed. In admin forms with several submit buttons only the pressed one spins
  (`ActionForm` passes the submitter's value).
- **Lift only on cards that are a target** (course, recommendation, pricing and certificate cards,
  `Card lift`): a static panel that rises looks clickable. The catalog and dashboard course cards
  lost `overflow-hidden`, which would cut the shadow; their cover and progress bar round their own
  corners (15px = 16px card corner inside the 1px border), so they look the same.
- **Fields:** focus adds the 4px blue glow (only its colour changes); an error turns the border red
  and shakes the control once per new message (320 ms, transform, not with reduced motion); a
  `success` line is 12px green with a ✓ that pops (FormStates "Sinf topildi"). Disabled fields use
  the board's `#2A3242` / `#0C1018` / `#6B7280` instead of 50 % opacity.
- **Copy buttons** (`CopyButton`) show "Nusxalandi" for 2 s on top of their label, so the width
  stays; the confirmation is also announced. The certificates and article pages use it.
- **Tabs:** one 2px line slides to the active tab (translate + scaleX). The server HTML draws the
  active tab's own border in the same place; the line takes over after hydration, so the first
  paint and the no-JavaScript page are unchanged. Panels fade in only after a switch.
- **Accordions:** the course syllabus opens at once and the modules below slide into place (FLIP);
  the lessons fade in. Height is never animated. The lesson sidebar's modules got the sidebar's
  own background (`bg-base`) so a sliding module covers the one it passes. FAQ answers fade in
  when opened.
- **Progress bars** keep their `width`; the fill grows from the left on first paint (scaleX) and
  scales from the old value to the new one when it changes.
- Switches, checkboxes, segmented controls, radio cards, quiz options and icon buttons press to
  0.98 (`press`, which carries their colour transitions too).

### Overlays and toasts (part 11.3)

- **Dialogs** scale in (200 ms) over a fading scrim and scale out (120 ms); the content is itself
  the fixed element, because Radix keeps a portal child mounted only while that child's own exit
  animation runs (a centring wrapper made the exit vanish). Desktop dialogs carry the floating
  shadow of the v2.2 modal boards.
- **Below 768px every dialog is the v2.2 bottom sheet** (MobileOverlays board): it slides up from
  the bottom, has the 40×4 handle and full-width 48px buttons with the action above "Bekor
  qilish". Pulling the handle down past 96px (or a flick) closes it; a short pull springs back.
- **Dangerous dialogs** (stop lab, finish exam, admin confirmations, danger questions) use
  `dismissible={false}`: a click on the scrim and pulling the sheet do nothing (v2.2). **Esc still
  closes them**, as the brief asks for every overlay; Esc equals "Bekor qilish", which is the
  first button and gets the focus. How to reverse: `onEscapeKeyDown` in `DialogContent`.
- **Menus and tooltips** grow from their trigger's side (`motion-popover`, Radix's transform
  origin) and shrink on close; menus got the raised shadow of the Menus board. The admin drawer
  slides from its side. Radix moves focus in and gives it back to the trigger.
- **Toasts** (`toast()` and one `<Toaster>` in each app's root layout, on Radix Toast): the
  Toasts board's look (380px, card, tone border and icon, 40px close), top right, on mobile at the
  bottom with 12px sides; newest on top; at most three, a fourth makes the oldest leave. Success
  and info close after 5 s, errors and warnings stay. A 2px line drains along the bottom; it pauses
  exactly when Radix pauses its timer (hover, focus, window blur), by listening to Radix's
  `toast.viewportPause` / `toast.viewportResume` events. Toasts slide in from the edge, can be
  swiped right, and the others slide to their new place (FLIP from a MutationObserver, since Radix
  removes a closed toast after its exit animation, outside React's render). Reduced motion: fades,
  and no drain line. The certificate "Havolani nusxalash" shows the board's blue "Havola nusxalandi"
  toast.

### Navigation and data (part 11.4)

- **Route progress.** `<RouteProgress>` (one per app, in the root layout) is a 2px gradient bar at
  the top. It is started by Next's `onRouterTransitionStart` hook in `instrumentation-client.ts`
  (Next 15.3+), not by listening to clicks: the hook covers links, `router.push()` and
  Back/Forward. If a click handler stops the navigation (a future unsaved-changes guard), the
  hook never fires and no bar is left hanging. The bar shows only after 120 ms, creeps to 85 %,
  and fills and fades when the rendered path or query changes (15 s safety stop). A new path also
  fades the new `<main>` in (200 ms, opacity only); a query change (filters, tabs, the month chip)
  does not. Reduced motion: the bar fades in and out at full width, and the page does not fade.
  How to reverse: delete `instrumentation-client.ts` in each app and the component in the
  layouts.
- **Skeletons, not loading.tsx.** A `loading.tsx` also wraps every child route. Once a page
  streams, its status is already 200, so the real 404s of `/learn/<course>/<unknown lesson>`,
  `/courses/<unknown>` and the admin detail pages would turn into 200 (the a11y route test checks
  them). Instead, pages that never answer 404 wrap their data-bound part in a page-level
  `<Suspense>`, with a skeleton in the shape of the page (`components/skeletons.tsx`, SystemStates
  board: nothing before 300 ms):
  - web: the dashboard, the catalog and the article list;
  - admin: the overview and the users, courses, exams and payments lists.

  Headings that need no data stay real; the header of the cabinet pages is rendered in the
  fallback too. Detail pages (course, lesson, lab, exam, admin editors) keep waiting for their
  data: the route bar covers that wait. How to reverse: drop the `<Loading>` wrapper of a page.

- **Optimistic updates** where the answer is almost always yes:
  - **Enrol**: only for a signed-in learner whose plan includes the course (`free` courses, or
    `/me/subscription`'s plan ranked free < pro < team). Otherwise the action would redirect to
    sign-in or pricing, and the button must not say "yozildingiz" first. The button turns into
    "✓ Kursga yozildingiz", and the Toasts board's success toast ("Kursga yozildingiz / … —
    birinchi dars ochildi. / Darsga oʻtish →") shows at once. It stays across the redirect, since
    the Toaster is in the root layout. If the API says no, the button and toast are taken back
    and an error toast with the API's reason and "Qayta urinish" appears.
  - **Mark all read**: the rows turn read at once; the dot and the row background fade to their
    read colours (`duration-slow`). On failure they turn back, with the same kind of error toast.
  - **"Like" does not exist** in the API or the design, so there is nothing to make optimistic.

  For tests, the fixture API answers enrolments, and gives 503 to accounts whose name starts
  with "band" (busy).

- **Empty states with a way on** (the SystemStates board pattern):
  - "Katalogni koʻrish" (gradient pill, 44px) under "my courses", certificates and the profile's
    certificates;
  - "Tariflarni koʻrish" under the payment history and "Tariflarga qaytish" under an unavailable
    checkout; "Barcha lab muhitlari" under the empty "Serverlarim";
  - "Filtrlarni tozalash" (the agreed text link) wherever a search or filter matched nothing:
    catalog, playgrounds, articles, docs search;
  - admin: "Filtrlarni tozalash" (outline) when a status filter is set, else the page's own add
    link (courses, exams, articles); payments only clear the filter.

  No action was invented where the list fills by itself or the board shows none: notifications
  (board: "Bo'sh holat" without a button), the admin event log, CSV exports, community events,
  forum and board, the CTF period board (the arena link is already on that page), and the
  lab/exam "no terminal" notice. Error pages already offer "Qayta yuklash" and "Bosh sahifa".

### Page by page (part 11.5)

- **DECISION — the landing hero follows the motion reference, not Main.dc.html** — The brief
  says the hero must be "exactly like the reference" (`design/index.html`, its timing table is
  the spec), and the reference's hero differs from the v2.3 Main board. The reference wins where
  they differ:
  - top padding 72px (board: 88px);
  - the window's left panel shows the lab task ("team-a namespaceʼidagi «debug» podini…", eight
    step segments) instead of the board's quiz question with three answers (`HeroQuiz` removed);
  - the terminal header has three window dots, "Terminal 1" and "● ulangan" instead of the
    board's tab bar and "Labni toʻxtatish"; the terminal goes on to the fixed pod
    ("pod/debug created") and ends at a blinking prompt;
  - three floating cards (Lab holati, Kube ball, Sertifikat), hidden at 1280px and below;
  - the first check reads "Roʻyxatdan oʻtish bepul" (board: "Karta talab qilinmaydi");
  - "Bepul boshlash" has the reference's green glow; the window's shadow is the reference's
    (`shadow-hero-terminal`, replacing `shadow-hero-glow` here).

  The cards keep the reference's "[N]" placeholders, as the page does elsewhere for numbers no
  API gives yet. To reverse: restore the hero block of `app/(public)/page.tsx` and
  `components/home/hero-quiz.tsx` from commit 7a6f2b2, and the `home.demo`/`home.checks`
  messages.

- **Sizes are the reference's rendered sizes.** The reference has no `box-sizing` reset, so its
  `min-height: 300px` terminal is 336px tall and its `min-width: 210px` cards are 244px wide;
  the app uses those rendered sizes. Measured at 1440px, every box of the window and the cards
  is within 1px of the reference (the page header above it is the app's own, 3px taller than
  the prototype's).
- **The hero moves with CSS only.** Every step is a CSS animation with the table's delay, so it
  runs from the first paint without JavaScript. The hero is the one place where text appears
  after the first paint, because the reference staggers it up (delays 0–0.65 s, so all of it is
  in place by 1.25 s); the terminal text is in the HTML from the start, and each character only
  fades in at its time (`<TypeLines>` with the table's times). Lighthouse on the landing after
  this change: mobile 100/100, LCP 921 ms (before: 99/100, 923 ms), CLS 0. Departures that
  keep to "transform and opacity only": the window's shadow is a layer that fades in (the
  reference animates `box-shadow`), the lab card's bar scales (the reference animates `width`)
  and the grid layer moves by `transform` (the reference animates `background-position`).
  Reduced motion: every piece in its final state, "Tekshirilmoqda…" removed, "+10" shown.
- **The rest of the landing** reveals as it scrolls in: the proof strip, the Labs/CTF pair, the
  companies block and the reviews stagger; the course grid staggers its cards; headings and the
  closing call to action rise. Nothing above the window is ever hidden (`<Reveal>` only hides what
  is still below it after hydration). "Stats count up": the landing's only real numbers are the
  CTF board's scores, so those count (`<CountUp>`, the server's HTML has the value); the "[N]"
  placeholders (students, rating) have no number to count. The course tabs' sliding underline and
  the cards' lift are the shared components' (part 11.2).
- **Filters animate their results** (catalog, articles, docs search, playgrounds): the cards
  that stay slide to their new places and new ones fade in one after another (`useFlip`, now
  with the `<Stagger>` step for entering items); cards that drop out go at once, so the result is
  never late. In the docs sidebar the group headings and the pages are moved one by one, never a
  group as a whole, so nothing moves twice.
- **The syllabus accordion** already opens smoothly (part 11.2: the lessons fade in and the
  modules below slide, transforms only); nothing was added.
- **DECISION — a start bar on the course page, built from the page's own parts** — The brief
  asks for a sticky "Boshlash" bar that slides in on scroll; no board draws one. It is the course
  card's own button ("Kursga yozilish", the same action, optimistic in the same cases) next to the
  course title, on the surface colour with the strong border and the floating shadow, fixed to
  the bottom of the window. Its button keeps the card's text: the design has no "Boshlash" on this
  page, and motion must not change text. It slides up once the course header has scrolled away
  and goes while the card's button or the footer is in view, so two buttons are never on screen
  together and the footer is never covered. On a short course page at 1440×900 that leaves no
  room, so it does not appear there; on phones (card at the end of the page) it does. Closed, it
  is `inert` and hidden. To reverse: remove `<StartBar>` from `courses/[slug]/page.tsx`.
- **Reading progress on articles and docs**: a 2px bar in the CTA gradient across the top of the
  window (under the route bar), filled as far as the reader has got through the article or the
  docs page. It follows the scroll, so it never moves by itself; it is decorative.
- **Sign-in pages (the identity server's theme).** Each page is a new document, so:
  - the form column rises when a page opens (also on the web app's own sign-in problem pages);
  - after a switch between "Kirish" and "Roʻyxatdan oʻtish" the tabs stay and the form slides in
    from the side of the chosen tab (the tab leaves a note in `sessionStorage` for the next
    page); reduced motion: a short fade;
  - a page the server shows again with its error does not move: the field shakes and its error
    fades in (part 11.2);
  - every form sends once: the pressed button spins (the two-button forms spin the one that was
    pressed), a second Enter or click does nothing, and Back to a page kept by the browser makes
    the form usable again (`useSending`);
  - no white flash: the pages are drawn by script, so `index.html` makes the document dark from
    the first byte (`color-scheme: dark` and the base colour inline, before the stylesheet). The
    app pages after a sign-in already declare `color-scheme: dark` in their first bytes.
- **Dashboard.**
  - The four stats tiles rise one after another (`<Stagger>`) with the page.
  - Every progress bar fills from the left, and the module rings count up to their value
    (`CountUp`). A bar that starts below the window fills when it scrolls in.
  - The month grid fades in column by column: one stagger step (60 ms) per column, or half a step
    in the profile's 26-column grid, so it ends within the entrance limit. Choosing another month
    draws the new grid the same way. Below the window, it waits until it is seen.
  - These three share `usePlayWhenVisible`, which `<TypeLines>` already used: off-screen CSS
    entrances go back to their start while nobody sees them and play when seen.
- **DECISION — the "continue learning" highlight is one soft pass of light** — The brief asks
  for "a gentle highlight" and the design has none. Once the card has appeared, a band of the
  accent colour (#60A5FA at 12 %, token `gradient.sheen`) crosses it once, from 0.32 s to 1.2 s,
  at an even pace. It ends beyond the card's edge, so the card at rest is the design's. It moves
  by `transform`, never repeats, and is absent with reduced motion. Why: a highlight that stays
  (a glow, a border) would change the design's colours; one that repeats would distract on the
  page learners see most. To reverse: drop `motion-sheen` from the card in `learn/page.tsx`.
- **Lesson.**
  - A lesson marked done while the sidebar is on screen gets its check drawn. The box beats once,
    and a cover in the box's own colour slides off the ✓ from left to right (`motion-check`,
    transform only). A page that opens with the lesson already done shows it done, with no
    animation (`useBecameTrue`).
  - The module rings count to their new value; the course bar scales to it (part 11.2).
- **DECISION — the "+N" chip shows what the API really credited** — The API's answer to a
  completion has no points, and the backend credits them shortly afterwards from its outbox
  (about 0.5 s; video and text lessons 10, quiz 20, lab 30, finishing a course 100 more). The
  screen reads the learner's KUBE total (`/me/stats`) before sending the completion. Then it asks
  again with growing pauses (0.3 to 2.4 s, about 4.5 s in all) until the total grows. Then
  "+N KUBE" pops in (the landing hero's green chip) and "Jami: … KUBE" counts up from the old
  total to the new one. If nothing is credited in time (a lesson that counted before), nothing
  is shown. Why: a number copied from the backend's table would be wrong after any change there,
  and it would miss the course bonus; asking costs a few small reads after a click. Screen
  readers hear the final total, not the counting digits. Quiz passes show the same. To reverse:
  remove `<PointsEarned>` from `complete-lesson.tsx` and `quiz-lesson.tsx`.
- **DECISION — "next lesson slides in" moves the existing link** — The design draws
  "Keyingi: … →" at the bottom of every lesson, and it is already on screen. When a lesson is
  completed, the link slides in 16 px from the left (320 ms) and takes the focus. The pressed
  button has just been replaced by "✓ Dars tugatildi", and the next lesson is where the learner
  goes on. A second "next" button would repeat the link. Reduced motion: the focus moves, nothing
  slides.
- **DECISION — finishing a course: a one-time celebration in a dialog, then the certificate**
  - When the last lesson counts on the lesson screen (the course reaches 100 %), a dialog opens.
    Confetti (28 pieces, the design's accent, green and amber, transform and opacity only,
    1.2 s) bursts behind the "KURS TUGATILDI" badge, under "Tabriklaymiz, kursni tugatdingiz!"
    (worded like the design's exam result).
  - The certificate card (the profile's compact card) rises in once the API has issued it. Its
    place shows a skeleton of the card until then. A course whose certificate waits for the exam
    says so and leads there.
  - Once: it opens only for a course finished on screen. `localStorage` also remembers it, in
    case the course gets new lessons later. Closing it moves focus to the next lesson's link.
  - Reduced motion: no confetti; the badge and the card simply appear.
  - Labs do not trigger it yet: in Phase 1 a lab is only reported, and the checker verifies it
    later, so a course never finishes on the lab screen.
  - Why a dialog: the design has no "course finished" screen, and a dialog keeps the lesson
    page's layout as it is. It also brings focus handling, Esc and the mobile sheet. To reverse:
    remove `<CourseComplete>` from the lesson page.
- **CountUp, two fixes found while building this.** It counts by the frames' own clock (a slowed
  or paused timeline gave negative progress). A number that has counted once and then changes
  on screen now shows its new value: before, a hydrated module ring would have kept the old one.
- **Lab.** The LabStates board's cards, each with its motion:
  - provisioning: a ✓ pops in for each step done, the current step's ring turns, and the bar
    fills;
  - checking: the conditions are ticked one by one;
  - failed: the card shakes gently once (4 px; reduced motion: it simply appears);
  - the last five minutes: the minutes pill pulses (three times, as they begin);
  - the header's dot pulses (three times) while connecting;
  - a lost connection: a layer fades in over the terminal with the board's "Qayta ulanmoqda…
    (n/5)" pill and its signal icon pulsing.
  - Each new state is a new card that rises in. The shared parts are `LabStateCard`,
    `LabConditions` and `LabReconnecting` in `@kubesec/ui`.
- **DECISION — lab sessions run in a mock until the API has them** — The backend has no
  lab-session API yet (Phase 1 only records a lab as reported), so nothing real can provision,
  check or expire. With mocks on (`NEXT_PUBLIC_USE_MOCKS`), `useMockLabSession` plays the
  board's states:
  - "Qayta boshlash" provisions a new environment: three steps of 0.8 s, then an empty shell.
    The page opens ready, as the board's "warm pool" note says.
  - The design's "Tekshirish" replaces "Bajardim". It checks each step for 0.6 s. A step counts
    when its command ran in this session's shell, the opening transcript included. When all
    pass, the lab is reported to the API as "Bajardim" did.
  - A session lasts 45 minutes. In the last five, the warning card appears under the terminal,
    with a toast. "Uzaytirish" adds 15 minutes and closes both. At zero the terminal goes away,
    and the "Sessiya yakunlandi" card offers a new start.
  - The browser going offline shows the reconnect layer; five tries, 2 s apart.
  - The step texts are neutral: the board's "Tarmoq siyosatlari qoʻllanmoqda" belongs to its
    netpol lab, so step 2 reads "Lab sozlamalari qoʻllanmoqda". A passed check shows the lab
    screen's own success card.
  - The mock never reaches the queue and provisioning-error cards. `/dev/states` shows them,
    built from the same parts (part 11.6).
  - `?labSeconds=N` starts a shorter session (mocks only), for tests and review.
  - With mocks off, the screen is as before ("Bajardim"). Why: the board's motion needs states
    to move between, and a mock with the board's own words shows them without inventing an API.
    To reverse: drop the `shell` branch in `lab-screen.tsx` and `lib/mock/lab-session.ts`.
- **Exam.**
  - The next question and its choices slide 16 px in from the side they came from: from the
    right after "Javobni tasdiqlash" or "Keyingi", from the left after "Oldingi" (200 ms,
    `motion-shift`). The first question comes with the page and does not move. Back from the
    hint tab it is simply shown again. Reduced motion: a 120 ms fade.
  - The progress segments change colour at once: the brief animates only transform and
    opacity.
- **DECISION — the exam timer pulses in the last five minutes** — The design's timer pill is
  amber all the time, so colour cannot warn. In the last five minutes it pulses, as the lab's
  minutes do: one rule for every countdown on the site. It stops at zero, when the attempt is
  submitted. Reduced motion: no pulse; the time itself is always there. To reverse: drop
  `hurry` in `exam-screen.tsx`.
- **Exam result.**
  - The score counts up from 0 when the page comes from the exam. A result opened directly
    shows its number at once, like every `CountUp` on screen at load.
  - The four tiles rise one after another, like the dashboard's.
  - The answers come one by one: each row rises a stagger step after the one before, and its
    "Toʻgʻri" / "Xato" verdict pops in 200 ms after its row. Ten rows end within 1.2 s. From the
    12th on, rows share one delay. A list below the window waits until it is seen. This uses
    the new `<Stagger when="view">`, which plays like `mount` on screen and waits below it.
- **Leaderboard.**
  - The podium places rise #1 first, then #2 and #3, and the table rows one after another. Below
    the window they wait until seen (`<Stagger when="view">`; `DataTable` takes `stagger`).
  - Another period ("Hafta", "Oy", "Barcha vaqt") ranks everyone again without a jump. Places
    that stay on the podium or in the table slide to their new places, and newcomers fade in
    (FLIP, `<FlipGroup>` around the board, `data-flip` on each place).
  - Someone moving between the podium and the table fades in at the new place, because a card
    sliding into a row would change shape on the way.
- **DECISION — "the user's own row highlights": the accent light comes up over it once** — The
  design marks the learner's row with its blue background (`bg-accent-soft`), and that stays
  as drawn. The motion adds one soft pass of the accent at 12 %, the "continue learning"
  colour. It rises with the row, peaks at about half a second, and is gone by the end of the
  entrance (1.2 s); it runs again when a new period brings the row in. On the podium it covers
  the card; on a row, each cell, because a table row cannot hold a positioned layer
  (`motion-highlight`). Only opacity changes. Reduced motion: none. Why: a light that stays
  would change the design's colours, and one that repeats would distract. To reverse: drop
  `motion-highlight` in `ctf-board.tsx`.
- **FLIP measures places in the layout.** `createFlip` now leaves out an item's own transform
  when it measures, so a list first measured while its entrance was still rising does not
  "slide" items that never moved.
- **The fixture leaderboard ranks per period** (`e2e/api/learner.ts`): all time as before (the
  learner third), the month fourth (in the table) and the week first, so the tests and the
  videos show places changing.
- **Profile, certificates, notifications, settings.**
  - Tabs: the new panel fades in after a switch (part 11.2). Radix removes the old panel at once.
    A true cross-fade would hold both panels over each other, and that needs absolute
    positioning, which would change the layout.
  - Certificates rise one after another, as the other card grids do.
  - The unread dots and rows fade to their read colours when marked (part 11.4). The bell's dot
    in the header now fades out too, once everything is read (`<Presence>`, `motion-leave`). It
    was cut off at once when the header was drawn again.
- **DECISION — "new notifications slide in": the unread ones, when the page opens** — The API
  has no push (no stream or socket for notifications), so nothing new can arrive while the
  page is open. "New" means not read yet. Those rows slide in 16 px from the right, one
  stagger step apart, with the page. The read ones are simply there. Reduced motion: a short
  fade. When the API gets a stream, the same `motion-shift` can bring each arrival in at the
  top. To reverse: drop the `className` and `style` that `notification-list.tsx` passes.
- **DECISION — "settings save shows inline success": the FormStates success** — After a save
  the note under the form ("Saqlandi", in the live region that was already there) fades in
  with a ✓ that pops: the success line of the FormStates board, as `Field` shows it. The ✓ is
  added; the design draws no saved state. The note is a shared `SaveStatus` in `@kubesec/ui`,
  which admin forms use as well (part 11.5, admin).
- **Admin tables.**
  - A row lights up under the pointer in `bg-card`, the colour of a highlighted menu item and of
    the sidebar's hover. While its "•••" menu is open it stays lit in `bg-accent-soft`, the
    selected tint of cards, radio cards and quiz choices: that is the row the menu acts on.
    Colour only, 120 ms.
  - The header row sticks to the top of the window. A table in a container of 760 px or more
    clips instead of scrolling sideways (`overflow: clip`), because a scrolling box would hold
    the sticky header inside itself. Clipping both ways keeps the card's rounded corners: with
    `overflow-x: clip` alone the header's square corners showed over them. Below 760 px tables still scroll sideways, and there the
    header does not stick.
- **DECISION — no sort indicator and no bulk-select bar** — Neither exists to animate: no admin
  board draws a sort arrow, a row checkbox or a bulk bar, and the API has no sort parameter and
  no bulk endpoints (the only list of ids is for marking notifications read). Building them would
  add controls the design does not have, and the bar would act on nothing. When the API gets
  them, the bar can come in with `<Presence>` and `motion-up`, and the arrow can turn with a
  transform. To reverse: add the controls first; nothing here stands in the way.
- **DECISION — "wizard steps slide": nothing to slide yet** — The app has no wizard. The v2.3
  package adds AdminCourseNew (a four-step wizard) and other new-item boards, newer than the
  v2.2 screens the admin was built from; "+ Yangi kurs" is still one form, as v2.2 draws it.
  `motion-shift` (the exam's question slide) is ready for the steps. To reverse: build the
  wizard from the v2.3 board, then give each step `motion-shift` with the direction of travel.
- **Saving in place.** Every admin form (`ActionForm`) shows the FormStates success after a save:
  "✓ Saqlandi", the ✓ popping, in its live region, as in the learner's settings (`SaveStatus`).
  The toasts of the AdminDialogs board stay for actions in dialogs.
- **DECISION — leaving with unsaved changes asks first** — The Interactions board lists it: any
  admin form, leaving with an unsaved change, opens "Saqlanmagan oʻzgarishlar". A form counts as
  changed from the first input until a save succeeds. Then a click on a link to another page of
  the app opens the dialog. "Bekor qilish" (the default, with the focus) keeps the page and what
  was typed, and the focus goes back to the link. "Saqlamasdan chiqish" goes on. Closing or
  reloading the tab gets the browser's own question. The text is new: the board names the modal
  but does not draw it. Back and Forward ask too since the follow-ups (see "Back and Forward ask
  first" below). To reverse: drop `<UnsavedGuard>` from `action-form.tsx`.
- **Focus after a dialog opened without a trigger.** Radix gives the focus back to the dialog's
  trigger only. A dialog opened from state (the unsaved-changes question, a dialog opened from a
  menu item) now gives it back to what had it when it opened, if that is still on the page
  (`DialogContent`). Before, it fell to the page body.
- **DECISION — modules and lessons are dragged by their "⋮⋮" handle** — The AdminCourseEditor
  board draws "⋮⋮", the usual drag handle, and the brief asks for drag-and-drop. A press that
  moves at least 4 px drags. A press that does not move opens the menu, as before, so the menu
  stays the way for keyboards, screen readers and phones.
  - The row is lifted (the raised shadow) and follows the pointer within its list. Modules move
    among modules; lessons move within their module. Moving a lesson into another module stays
    with the menu, because a lesson dragged across modules would need the whole outline as one
    list. The others slide aside to make room. An item is passed once the dragged one's edge is
    past its middle, so items of any height can be passed. Esc or a cancelled touch puts
    everything back.
  - After the drop everything slides on from where it was seen to its new place (FLIP).
  - Keyboard: Alt+↑ and Alt+↓ on the handle move the item at once (`aria-keyshortcuts`). The
    menu's "Yuqoriga surish" and "Pastga surish" stay.
  - Every move is announced in a live region, for example "Pod hujum yuzasi: 1-modul, 2-dars".
    The focus stays on the handle: the move reorders the page, which would drop it.
  - The new order shows at once (`useOptimistic`) and is saved behind it (`PUT …/outline`, the
    whole order). If the save fails, the old order slides back and the error shows under the
    list. The handles stay usable while it saves. Next.js runs server actions one at a time, so
    the last move wins.
  - Reduced motion: the dragged row still follows the pointer (that is the user's own
    movement); the others jump, and nothing slides after the drop.
  - Why no library: see "Library: none added". `startDragReorder` in `@kubesec/ui` is about 140
    lines. To reverse: drop `onDrag` from the two `RowMenu`s in `structure.tsx`.
- **DECISION — 404 and error pages: the terminal floats** — The illustration of the NotFound
  board is its terminal (`kubectl get page …`). It floats as the landing's cards do: 6 px up
  and back in 5 s, once, then it rests (`motion-float`; it looped until the follow-ups, see
  "loops stop within 5 s"). The same goes for the error pages, which share the layout, and for
  the admin's 404 and error pages. No cursor or extra prompt line was added: the board draws
  none, and a line would change the layout. Reduced motion: it stands still. The sign-in theme's
  error page has no illustration (a heading, the message and a button in the card), so nothing
  loops there; like every sign-in page that shows a server error, its card does not move. To
  reverse: drop `motion-float` from the four terminals.

### Review material (part 11.6)

- **DECISION — `/dev/states` in the web app, no Storybook** — The repository has no Storybook, and
  adding one would add a toolchain to keep up for one page. The page is in the web app instead.
  `next dev` serves it, and so do builds with the sample data (`NEXT_PUBLIC_USE_MOCKS=true`, the
  build the browser tests and the videos use). A production build without the sample data
  answers 404. It shows the states of the shared components side by side:
  - rest, hover, focus-visible, pressed, disabled and loading;
  - field errors and success; skeletons that turn into the card; empty and error states;
  - every overlay and toast; the motion primitives, each with «Qayta» to replay;
  - the lesson, course, exam, leaderboard, notification and settings moments;
  - every lab state (the real lab components fed a sample session); the admin table and
    dragging; the 404 terminal.

  How hover, focus-visible and pressed are shown: on this page only, a small script copies
  every CSS rule for `:hover`, `:active`, `:focus-visible` and `:focus-within` into a twin for
  `.force-hover`, `.force-active`… (the method of Storybook's pseudo-states add-on). The cells
  therefore use the real styles, and a test checks them against the button's own values. A
  "Reduced motion" switch does the same for the `prefers-reduced-motion` rules, inside the
  board. The JavaScript primitives (CountUp, FLIP, dragging) read the system setting only; the
  page says so. To reverse: delete `apps/web/app/dev`.

- **Small extractions for the page:** `PointsLine` (the "+N KUBE" chip and the counting total,
  without the API call) from `PointsEarned`, and `slideIn` (the next lesson's 16 px slide) from
  `CompleteLesson`. The screens use them as before.

- **DECISION — the videos: Playwright, a drawn pointer, VP9** — The videos are Playwright
  recordings (`e2e/playwright.videos.config.ts`, scripts in `e2e/videos/`), so they can be made
  again after a change with one command. They run with motion on, at a person's pace (pauses,
  typing with a delay, the mouse moving in steps). A recording has no mouse cursor, so the
  recording scripts add a ring that follows the mouse (in those pages only; it takes no pointer
  events). Registering is recorded on the real stack, because the fixture API has no sign-in
  page; the other videos use the fixture servers. Playwright writes VP8 at about 3 Mbit/s
  (33 MB for the eight files); re-encoded to VP9 with ffmpeg they are 6.7 MB with no visible
  difference (frames compared). Course → lesson: the fixture learner, once enrolled, continues
  where the course says (a text lesson); the video then opens a video lesson from the sidebar.
  The overlays video uses the states page, where every overlay type sits in one place.
  To reverse: delete `e2e/videos`, the config and `docs/motion/*.webm`.

### Checks (part 11.7)

- **DECISION — reduced motion is checked on every route** — `e2e/tests/reduced.spec.ts` (project
  `reduced`) opens every route of `e2e/routes.json` at 1440 px with reduced motion. It waits for
  hydration and for the streamed parts (no skeleton left). Then nothing may be moving. It
  scrolls to the end and back, and checks that nothing is moving, no element waits to be
  revealed, and the page looks the same as before. Clocks, the terminal and the video are
  masked. Differences of up to 16 levels per colour channel are allowed: after scrolling,
  Chromium draws some rounded edges again a few levels apart (measured: at most 6, a few
  pixels per page). A fade or a slide that was left over differs by far more. To reverse:
  delete the file and its project.
- **DECISION — one test per app takes the focus round every overlay** — It opens each menu and
  dialog of the app with the mouse, checks that the focus is inside, closes it (Esc, or
  "Bekor qilish") and checks that the focus is back on what opened it. For a dialog opened from
  a menu item, that is the menu's button. Learner: the header menus, the dashboard's two menus,
  the playgrounds' sort, the lab's stop dialog, the exam's finish dialog, a dialog from a menu
  item and the drawer. Admin: a row menu and its block dialog, a confirmation, the add-module
  dialog, a structure menu and its rename dialog, the lab session's stop dialog and the refund
  dialog. The celebration, the unsaved-changes question and the mobile drawer have their own
  tests. Toasts and tooltips take no focus.
- **DECISION — the bundle limit is measured on the code users get, each module once** —
  "+40 KB gzip for both apps together" is checked on `e2e/perf/shipped.ts`. It takes the
  client code of every route outside `/dev`, each Turbopack module once, gzipped as one
  stream, plus the CSS. Result: +35,944 bytes (web JS +16.8 KB, CSS +5.3 KB; admin JS +9.7 KB,
  CSS +4.1 KB). The sum of all files on disk grew +180 KB, and it is reported next to the
  limit's measure (`docs/motion/README.md`). That total also counts the dev-only states page
  (41.7 KB) and Turbopack's copies of shared modules in every route chunk, which nobody
  downloads. First loads grew 11.8 KB (landing) to 27.0 KB (lesson: check, points, confetti,
  sidebar FLIP). The baseline's "shipped" figures were computed in this part from the same
  pre-motion build (`.work/base-src`). To reverse: judge by `all` in `after.json` instead (then
  the limit is not met).
- **Found by the reduced check, fixed:**
  - A button with a loading text kept its spinner in the markup while idle. The spinner was
    invisible but turning, so an animation ran for nothing on every such button (with any
    motion setting). An empty box of the spinner's size now keeps the width; the spinner is
    there only while busy (unit test).
  - The unread notifications' page entrance faded in for 120 ms with reduced motion. It now
    uses `motion-shift-enter`, the same slide with no animation when reduced, like every
    entrance. `motion-shift` (the exam's next question) keeps its short fade, because there
    the content is replaced. At rest nothing changed: the pixel comparison of all 60 pages
    differs only in the random avatar initials of the test accounts.

## Follow-ups after step 11

- **DECISION — loops stop within 5 s (WCAG 2.2.2)** — Moving content that starts by itself and
  runs longer than 5 s needs a way to stop it. Every loop now ends by itself within 5 s and
  leaves its final state, so no pause button is needed:
  - `motion-float` (the landing's cards, the 404 and error terminals): one 5 s float (the
    landing's cards: 2.6 s, see "the landing hero in 4.5 s");
  - `motion-blink` (the hero's typing prompt, `<Cursor>`): five blinks, then the cursor stays on
    (the hero's prompt: one);
  - `motion-pulse` (exam and lab timers, the lab's connecting dot and reconnect signal): three
    pulses, 4.2 s;
  - the hero grid: 5 s of its 14 s drift, then it rests where it got to (now 4.5 s, about 15 px).

  The reference repeats the cards, the prompt and the grid; here they stop. Excepted, as the
  criterion allows: the spinner and the skeleton band, which move only while something loads
  (they say "busy", the "essential" case), and the lab terminal's own cursor, which is its text
  caret. The landing hero's intro (about 10 s, with a 6 s lab-card bar that the test excepted)
  was left as the reference has it at first; it is now 4.5 s and the exception is gone (next
  section). The check: `e2e/tests/reduced.spec.ts` now also runs
  every route with motion on (62 tests) and fails on any animation whose active time is over 5 s
  (`getComputedTiming().activeDuration`) and on anything still moving after 20 s. To reverse:
  set the iteration counts in `motion.css` back to `infinite` and the grid to `14s linear infinite`.

- **DECISION — Back and Forward ask first, through the Navigation API** — `<UnsavedGuard>` holds
  Back and Forward too. Measured first, in Chromium 160 under Playwright:
  - popstate cannot do it: it comes after the step, and listeners on one target run in the order
    they were added (`bubble,capture` for a bubble listener added before a capture one). Next's
    router listens on `window` from the first render, so it showed the other page and unmounted
    the form before the guard's listener ran;
  - the Navigation API's `navigate` event comes before the step, and for a step within the
    document it is `cancelable`; holding it keeps the page and its URL.

  So on a `traverse` that may be cancelled, the guard holds it and asks. "Saqlamasdan chiqish"
  takes the step with `navigation.traverseTo(key)`: after a held Forward, Chromium ignored
  `history.go(1)` (no event, no step; measured). The browser decides when a page may hold a
  step (HTML Standard, "inner navigate event firing algorithm": top-level, same document, and
  for the browser's own buttons only with history-action activation, which a hold uses up). So
  a second Back with nothing done on the page in between leaves; Esc does not count as an action
  (activation-triggering input events exclude it), a click or typing does. Back to another
  document (here: the sign-in page) and closing the tab get the browser's question
  (`beforeunload`). Support (MDN browser-compat-data): the Navigation API is in Chrome and Edge
  102+, Firefox 147+, Safari 26.2+; MDN's overview page still says cancelling a traverse is "not
  yet implemented", so only Chromium is known to hold it. Where it is not held, Back leaves as
  before. Test: "forms: Back, Forward and closing the tab ask first too when something is
  unsaved" presses the buttons through CDP's `Page.navigateToHistoryEntry` (what `page.goBack`
  uses), because `goBack` waits for a step that never comes. To reverse: drop `onNavigate` from
  `unsaved-guard.tsx`.

- **DECISION — the lesson video loads when it is played** — The lesson page's mobile Lighthouse
  score was 75 (median of 3; desktop 96). The report showed why: the browser fetched the video
  as the page loaded (`preload` auto; the test stream's playlist, init segment and two segments,
  1.79 MB), and Lighthouse's simulated slow 4G line (1.6 Mbit/s) charged that to the largest
  paint, the `<video>`: 7.38 s simulated against 0.50 s observed. The player now sets
  `preload="none"` (native HLS) and starts hls.js with `autoStartLoad: false`, calling
  `startLoad()` on the first play; until then the bar shows the lesson's saved position. Mobile:
  75 → 100, LCP 7,379 → 892 ms, time to interactive 9.6 → 4.6 s, page weight 2.32 MB → 525 KB.
  Desktop: 96 → 100, LCP 1,359 → 246 ms. The first press now waits for the playlist and first
  segment. Browser tests check both paths (native HLS, and hls.js with native HLS hidden): no
  segment before the press, playback after it. Not changed, with their size on this page:
  - fonts: 226 KB of 525 KB, eleven Latin files preloaded on every page (Inter 4 weights,
    JetBrains Mono 4, Space Grotesk 3). Fewer preloads would trade bytes for a later swap of the
    headings and code on all pages; every page scores 99–100 already;
  - hls.js: 179 KB gzip, loaded after hydration only where the browser has no native HLS
    (Firefox; Chrome 160 and Safari play HLS themselves). Loading it on the first press instead
    would add its download to that press;
  - Lighthouse's other notes: legacy JavaScript 14 KiB, unused JavaScript 27 KiB.

  To reverse: drop `preload="none"`, `autoStartLoad` and the `play` listener from
  `video-player.tsx`.

- **Found while testing, fixed:**
  - A dialog opened from a menu item gave the focus back to the menu's button only now and then
    (the step-11 test failed 8 times in 10). The dialog kept the menu item, which leaves with its
    menu's exit animation; which of the two focus returns won was a race. The dialog now keeps
    the menu's button (Radix labels the menu with it) from the start: 10 of 10 in both apps.
  - The reduced check on the lab page compared a screenshot taken before the terminal (xterm,
    loaded on demand) had drawn with one taken after; the mask then covered different areas. The
    terminal's box carries `data-terminal` from the first render, and the mask uses it.

## The landing hero in 4.5 s (follow-up)

- **DECISION — the landing hero in 4.5 s** — WCAG 2.2.2 counts the hero as one moving thing. Its
  intro ran about 10 s (the reference's timing table) and its prompt blinked until 13 s, so it
  needed a pause button or to be shorter. It keeps the reference's sequence in 4.5 s, loops
  included, so no pause button is needed. Times in seconds, then the reference's:

  | Piece                                                        | Now                 | Reference               |
  | ------------------------------------------------------------ | ------------------- | ----------------------- |
  | Pill, headline, text, buttons, checks rise                   | 0–0.9 (0.1 s apart) | 0–1.25                  |
  | Window rises                                                 | 0.4–1.2             | 0.9–1.9                 |
  | Cards slide out                                              | 0.8–1.6             | 1.6–2.7                 |
  | Three commands typed (about 80 characters a second), outputs | 1.1–3.5             | 2.4–7.9                 |
  | Lab card bar                                                 | 1.45–3.45 (2 s)     | 2.2–8.2 (6 s)           |
  | "Tekshirilmoqda…" → "✓ Bajarildi"                            | 3.3–3.7             | 7.9–8.3                 |
  | "+10" rises and fades                                        | 3.5–4.5             | 8.2–9.8                 |
  | Cards float once (2.6 s each)                                | 1.5–4.4             | from 2.5, 5 s, repeated |
  | Prompt blinks once                                           | 3.5–4.5             | from 8, repeated        |
  | Grid drifts                                                  | 0–4.5               | repeated                |

  Things overlap where they did not: the typing starts while the window is still rising, the
  cards float while the commands are typed. Reduced motion is unchanged (the final state). The
  check: a "with motion" browser test measures every animation in the hero section, the grid's
  pseudo-element included, from the first one's start to the last one's end: 4,500 ms over 143
  animations (it was 13,000 ms). The reduced check's exception for the lab-card bar is removed.
  The review video `docs/motion/landing-hero.webm` is recorded again. To reverse: restore the
  times in `motion.css` ("The landing hero"), `hero-demo.tsx` and the hero of
  `app/(public)/page.tsx` from commit 7334e88.

## Step 12: classrooms, live lessons, the 3-month heatmap

Contract: `packages/api-client` as committed in "step 12 contract" (backend decisions D-70 to D-79).
The fixture API (`e2e/api/classroom.ts`, `e2e/api/live.ts`) answers every new route with fixtures
typed against it. Nothing here edits the generated types.

- **Dashboard heatmap.** The v2.3 Dashboard board still draws the monthly calendar; the step 12
  brief replaces it by "FAOLLIK — OXIRGI 3 OY": 13 week columns × 7 days (Monday first, the
  current week last, days after today empty), 12 px cells, 3 px gap, month names above, Du/Cho/Ju
  at the left (rows 1, 3, 5), the streak and a Kam → Koʻp legend below, "Toʻliq yillik faollik ›"
  to `/profile`, a tooltip "[N] ta faollik · [SANA]" under the pointer. Data: `GET /me/activity`
  for the last 91 days (`lib/heatmap.ts`, unit tested). The cells use the shades of the profile
  heatmap, which are four (the API's level is 0–3), not five as the brief says; the legend shows
  those four. The columns fade in once, 40 ms apart (0.52 s plus the 0.2 s fade). The month and
  year selectors and `?month=` are gone (`lib/month.ts` too). To reverse: restore
  `components/learn/activity-card.tsx` and `lib/month.ts` from commit 7334e88.
- **Routes and access.** `/classes` and `/join/[code]` need a sign-in (proxy); `/live` and
  `/live/[id]` do not: public lessons are watched by signed-out visitors, the chat read-only. The
  studio (`/live/[id]/studio`) is in the signed-in group; a learner who is not the lesson's
  teacher is sent to the lesson page. The header is the learner's when signed in, the public one
  otherwise (`LiveHeader`).
- **Class page.** One route, two views by `role`: a student's tabs (Lenta, Topshiriqlar, Jonli
  darslar, Baholarim, Aʼzolar; `?tab=`) with the deadlines and the lesson plan at the side, and
  the teacher's single page (stats, gradebook, assignments, roster; assignment, announcement,
  invite and next lesson at the side). The feed merges `GET /classes/{id}/feed` and
  `GET /live?classId=` by date (D-72); the lesson on air is the banner and not repeated in the
  feed. The assignment badge is the lesson kind (D-71): Lab, Video, Matn, Test; "Kurs" for a
  course. An assignment opens the course page (`/courses/<slug>`), because the target has the
  course id but no slug or lesson slug.
- **CSV.** The browser has no token, so `/classes/[id]/gradebook.csv` is a route handler that
  asks the API with the server-side token and streams the answer on.
- **Chat socket (D-73).** A server action asks for the ticket; the browser opens the returned
  address. `lib/chat.ts` is the reducer (welcome replaces everything, so a reconnect starts
  clean; own messages are pending until `ack`; a broadcast that arrives before the `ack` is not
  shown twice), `components/live/use-live-chat.ts` the connection: close codes 4401, 4403, 4404,
  4410 and 4429 are final, 1001 and abnormal closes reconnect with a new ticket after 1, 2, 4 …
  at most 15 s, ping every 25 s. Moderation (delete, pin) is REST. Signed-out viewers ask for a
  ticket too; without one the chat shows the history of the page and no input.
- **Player states.** `lib/live.ts` maps the lesson state to the LiveStates board: countdown with
  the reminder (`scheduled`), waiting for the teacher (start time passed), on air, "Dars
  yakunlandi" while the recording is prepared (`ended`), the recording (`recording_ready`),
  cancelled; class-only and sign-in denials from `viewer.denial`. A YouTube recording is embedded
  (nocookie), other recording addresses open in a new tab. BigBlueButton lessons show a button
  that asks for a fresh signed address when clicked (it expires).
- **Studio.** The stream key is asked for on "Kalitni koʻrsatish", kept in the component's state
  only, dropped on "Yashirish" and on leaving; it is not in the page, in storage or in a URL, and
  the action is never revalidated. Rotating asks first. A BigBlueButton lesson has no key: the
  teacher joins as the moderator. Start and end also set the state locally, so the page does not
  depend on the socket's `state` message.
- **AdminLive (D-76).** No cost. Stats: lessons this month, watch minutes, recordings (minutes
  and count). Filters Barchasi / Efirda / Rejalashtirilgan / Yozuvlar and the search are in the
  address (`?filter=&q=`). The provider panel shows the YouTube channel (connect, disconnect) and
  the BigBlueButton status; a provider missing from `GET /admin/live/providers` is not shown and
  not offered in the schedule form. `/live/youtube/callback` posts `code` and `state` once and
  returns to the list (D-79).
- **Motion.** Entrances use the step 11 classes (`Stagger`, `motion-fade`); the only things that
  tick are the countdown and the studio clock (text, not animation). Everything stops within 5 s
  and reduced motion shows the final state.

Open contract questions (workarounds in brackets): the class detail does not say whether the
caller is the owner or a co-teacher (every teacher sees the role select and the archive button;
the API refuses what is not allowed); `AssignmentTarget` has no course slug or lesson slug (links
go to the course page, and the catalog's first hundred courses give the slugs); there is no list
of teachers for the admin's schedule form (all users, first hundred); the order of
`GET /live/{id}/chat` items is not stated (the page sorts them by time); the activity level is
0–3 while the brief speaks of five shades. (Answered on 2026-12-20: see "Follow-ups after step 12".)

## Follow-ups after step 12

The product owner's answers of 2026-12-20 to the step 12 report.

- **Heatmap: five levels in five colours.** The API's activity level is now 0–4 (0 actions, 1–2,
  3–5, 6–9, 10 or more; backend D-112). Every heatmap (dashboard, profile, the `/ui` showcase)
  draws them as `bg-heat-0` … `bg-heat-4`: #161B22, #0E4429, #006D32, #26A641, #39D353, new tokens
  `color.heat` in `packages/tokens/src/extensions.json`. This reverses step 12's "four shades of
  the profile heatmap". The v2.3 boards in the design package still show four blue shades
  (#11151F, #1E3A8A, #2563EB, #60A5FA); the colours follow the owner's answer, which names the
  Dashboard and Profile boards. The dashboard legend shows all five. The levels and their classes
  live in `packages/ui/src/lib/activity-level.ts`, outside the `"use client"` heatmap component,
  so server code (`lib/activity.ts`) can call `toActivityLevel`. To reverse: the four classes in
  `ACTIVITY_LEVEL_CLASS` and a clamp to 3.
- **BigBlueButton join link** (c813cd9). The lesson page no longer asks for the join address while
  rendering a BigBlueButton lesson: the button asks for a single-use link (60 s) and opens it at
  once. A link that could not be used comes back as `/live/[id]?join=expired|denied|ended|unavailable`,
  shown under the button until the next try.
- **Assignment links from the API.** `AssignmentTarget` now has `courseSlug` and `lessonSlug`. A
  student's "Ochish" opens the lesson itself (labs on their own screen, `learnItemHref`), or
  `/learn/<course>` for a course (`assignmentHref` in `lib/classroom.ts`, unit tested). The
  catalog lookup of the first hundred courses is gone. The teacher's assignment form still needs a
  list of courses to pick from: `allCatalogCourses()` reads every page of `GET /courses`.
- **Teachers in the admin schedule form.** The "first 100 users" lookup is gone. The form's teacher
  field is a search over `GET /api/v1/admin/teachers` (backend D-113, D-114): accounts with the
  teacher role that are not blocked, by name or e-mail, 20 at a time with "Yana koʻrsatish". The
  roles are core-api's copy (from each person's sign-in and from role changes in this app; since
  2026-12-20 Keycloak is not asked), so a teacher appears after their first sign-in or once the role
  is given here. It loads when the dialog opens, not with the page. The choice is a radio group
  (`teacherId`, required); the chosen teacher stays in the list while another search runs, and an
  invited teacher is marked "Taklif yuborilgan". Enter in the search box searches and does not send
  the form. The board AdminLive has no schedule dialog, so the picker follows the dialog's fields.

## The segmented tab control (follow-up, 2026-12-20)

The classes ("Faol (0) / Arxiv (0)") and live ("Kelgusi darslar / Yozuvlar") tabs used
`SegmentedNav`'s default style, the auth switch's `gradient`. That style was made for two
full-width halves: no padding, no gap, `flex-1`. On a row sized to its content, the active
gradient pill shrank to a circle or let the label overflow.

- **The boards' page tabs are a style of their own.** Classrooms, LiveSchedule, LiveLesson,
  TeacherClassroom and AdminLive all draw the same control:
  - the track: border #2A3242, #0C1018, 4px padding and 4px gap;
  - each item: 36px high, 14px each side, 14px text;
  - the active item: a #E5ECF7 pill with 600-weight text.

  That is the new `tabs` variant, and `SegmentedNav` now defaults to it. The auth switch names
  `variant="gradient"`. The active pill is therefore light, as drawn, not gradient.

- **One rule for every variant.** Every item:
  - is as wide as its label plus its padding (`shrink-0`, `whitespace-nowrap`);
  - sits 4px from the next one;
  - has its own focus ring (2px accent, 2px offset).

  `light` (Leaderboard), `warning` (Lesson), `accent` (Playgrounds) and `gradient` (Auth) have no
  gap on their boards; they gained the 4px gap the owner asked for. `chip` keeps its 8px. The
  selected state uses one variant, `chosen:` (base.css), because Radix marks it `data-state="on"`
  in a toggle group and `"active"` in tabs.

- **A row that does not fit scrolls sideways.** Labels never wrap, and pills are never squeezed.
  This applies to `tabs`, `light` and `gradient`. At 390px it happens to the gradebook filter
  (3 items) and to the admin live filters (4 items).
  - The scrollbar is hidden.
  - The edge that hides more items fades out over 24px (`data-overflow`).
  - The track's 4px padding holds the focus ring and the 44px hit area.
  - `useScrollTrack` centres the chosen item on load and the focused item on focus. Chrome's own
    focus scroll stops once an item is partly visible; the browser test caught a half-hidden
    "Topshirmaganlar" with its ring cut off.
  - `warning` and `accent` hold fixed short labels and keep the board's 3px track, which a
    scrolling box would clip.
  - To reverse: drop `scrolls` from the three variants, and the rows overflow the page instead.
- **No page-local copies.**
  - The live chat's hand-made tablist is now `Tabs variant="pill"`: the same classes, real
    `tablist`/`tab`/`tabpanel` semantics, and no sliding line.
  - The admin live filters were badge-style `FilterLinks`; AdminLive draws them as these tabs, so
    they are `SegmentedNav` now. The other admin lists keep `FilterLinks`, as on AdminUsers.
  - The teacher's assignment form keeps its `Select` (step 12: course or lesson, not the board's
    Lab/Modul/Imtihon/CTF).
- **The browser test measures instead of comparing pixels** (`e2e/tests/segmented.spec.ts`,
  project `segmented`). A pixel baseline made on Fedora would differ from CI's Ubuntu by font
  anti-aliasing. The test checks, in the browser:
  - every label on one line inside its padding (≥ 7px), and 4px gaps;
  - the chosen pill painted and visible on load;
  - the track inside the window, scrolling and fading when it overflows;
  - no page overflow;
  - a focus ring per item that the track does not cut off;
  - points 21px above and below each item's middle reaching the item.

  It runs at 1440 and 390 on:
  - `/dev/states#segmented` (short and long labels: link tabs, panel tabs, toggle group, the
    420px auth switch);
  - every route that uses the control: /classes (both tabs), a teacher's class (gradebook),
    /live (both tabs), a live lesson (chat), /ctf, /play, /articles, a lesson (sidebar filter),
    /ui and admin /live.

  It attaches a screenshot of each control at rest to the report. With the old look on `tabs`, it
  failed on padding and gap at both widths, and found a 606px-wide page at 390. The auth theme is
  not served in the fixture suite; its `gradient` style is checked through the demo.

## Community and CTF: gaps found and closed (follow-up, 2026-12-20)

The Community board (`Community.dc.html`), the CTF tabs (`Leaderboard.dc.html`), the running pages
and core-api's OpenAPI were compared. The community page used no sample data; the CTF screen
shows its samples (active competition, flag and competition counters) only with
`NEXT_PUBLIC_USE_MOCKS`, so not in production.

**Gaps found**

1. Forum threads were plain text: no thread page, so `GET /threads/{id}` and the replies
   (`GET`/`POST /comments?target=thread:{id}`) had no screen.
2. No way to ask: `POST /threads` had no screen.
3. The moderation routes `POST /admin/threads/{id}/hide` and `/admin/comments/{id}/hide` had no
   screen; core-api admitted administrators only.
4. The forum ignored `nextCursor` (50 threads, then nothing) and the `tag` filter.
5. An empty forum drew an empty bordered list under its empty state.
6. Any one failing API (events, threads, leaderboard) took the whole page to `error.tsx`.
7. The tabs were not in the address: a link, a reload or "back" always opened "Tadbirlar".
8. Every event's "Roʻyxatdan oʻtish" led to /register, also for signed-in users (there is no
   event sign-up API).
9. "Telegram guruh" linked to `#`.
10. Comments on articles and docs: a failed load showed nothing, no paging after 100, no
    moderation.
11. A forum-reply notification had no `link`, and the notifications page ignored `link` for every
    kind.
12. Not buildable without a new API: CTF competitions and "Mening bayroqlarim" (Phase 3
    ctf-service; the tabs say "not available"), the community CTF table's "Yechilgan" and the
    board's BAYROQLAR/LABLAR columns, and event sign-up.

**What was built**

- **Moderation (core-api D-115; corrected by D-117, see the next section).** The two hide routes
  admit the `teacher` realm role as well as administrators; the audit row names the teacher. The web shows "Yashirish" to the same roles
  (`lib/moderation.ts`); core-api checks the role on every call.
  - It asks first (a danger dialog). Hiding a thread returns to the forum with a toast; hiding a
    comment removes it in place.
  - There is no unhide route; the dialog says an administrator restores it.
- **Thread page** `/community/threads/{id}` (public; replying needs a sign-in). The boards have no
  screen for it, so it is built from the article page's parts:
  - back link, tag (opens the forum filtered by it), title, author and date;
  - the body as plain text (core-api: never HTML), line breaks kept;
  - replies in the article's comment panel.

  An id that is not a UUID, a hidden thread or an unknown one is the 404 page.

- **"Savol berish"** (signed-in): a dialog with title, tag and text, limits from D-43, checked
  before the API. Each wrong field gets its own message. The form is sent from `onSubmit`,
  because React 19 clears a `<form action>` after every action, and a 10 000-character question
  must survive a wrong tag. The comment form does the same and clears itself only on success.
  Signed-out visitors get "Savol berish uchun kiring".
- **Forum list.**
  - Each row's title links to the thread and covers the row; the tag is a link of its own (the
    filter).
  - The filter is shown as "#tag tegi boʻyicha savollar" with "Barcha savollar". A tag core-api
    would refuse is ignored.
  - 20 threads a page, with "Keyingi sahifa →" (`?cursor=`) and "← Birinchi sahifa".
- **Tabs in the address**: `?tab=forum|ctf` (events has none), through `history.replaceState`, so
  switching costs no request. The forum's tag and page are kept.
- **Error and empty states per tab.** Each API loads on its own (`loadOptional`). One that fails
  shows "Nimadir notoʻgʻri ketdi" and "Qayta yuklash" in its tab; the others still work.
- **Events**: "Roʻyxatdan oʻtish" only for signed-out visitors (it means an account; there is no
  event sign-up).
- **Telegram**: `contact.telegramGroupUrl` is `null` until the real address is known, and the
  button is hidden. To reverse: set the URL in `lib/content/contact.ts`.
- **Comments everywhere** (articles, docs, thread replies):
  - "Hali izoh yoʻq." when there are none;
  - an error line with "Qayta yuklash" when the load fails;
  - 50 at a time with `?after=`;
  - "Yashirish" for moderators.
- **Notifications**: a notification with a `link` (core-api only writes app paths; `//` is
  refused) opens it. Its title's link covers the row. core-api now links a forum reply to its
  thread.

**Fixture API** (`e2e/api/forum.ts`): per-user forum state. It has 25 threads (a second page),
replies by thread, create, and hide with the role check. Names that start with "teacher" have the
teacher role. The tag `xato` answers 503, for the error state.

**Tests**: six browser tests in `web.spec.ts` ("community forum"), plus the tab address in
"profile, CTF and community tabs". The forum and a thread (signed out and in) are in
`routes.json`, so the a11y and reduced-motion suites cover them. Mutations caught: moderation
hidden for teachers, a `<form action>` new-question form, notification links ignored, tabs not in
the address, and the forum error state replaced by "no threads".

## Moderation by role and class, lesson comments, hidden content for its author (follow-up, 2026-12-20)

The owner corrected D-115: not every teacher moderates the whole forum (core-api D-117).

- **Who sees "Yashirish".** Moderators (the new realm role `moderator`) and administrators
  (`AUTH_ADMIN_ROLE`) see it on threads, replies, and article and docs comments, decided from the
  session's roles (`canModerate` in `lib/moderation.ts`). Teachers see it only on lesson comments,
  and only where core-api says yes: `canHideComments` asks
  `GET /api/v1/admin/comments/rights?target=lesson:{id}`. The question is asked only for a teacher
  on a lesson page that has comments. core-api checks every hide again.
- **Lesson comments** (new, D-117). The lesson page shows the shared `Comments` block under the
  previous/next links, at the text column's width (760 px). The Lesson board has no comments; the
  place and the look come from the Docs board, whose comments follow its previous/next links.
  Placeholder "Dars boʻyicha savol yoki fikringizni yozing…".
- **The author sees what was hidden.** Their own hidden comment or reply stays in the list with a
  warning badge, "Moderator yashirgan · faqat siz koʻrasiz", and without "Yashirish". Their hidden
  question opens with a status note, "Bu savolni moderator yashirdi. Uni faqat siz koʻrasiz, unga
  javob yozib boʻlmaydi.", and with no reply form. Counts are of visible replies. For everybody
  else hidden content is gone, as before: a hidden thread is a 404. The confirm dialogs now say
  that the author still sees it.
- **Admin role editor.** The role checklist has a sixth entry, "Moderator (forum va izohlarni
  yashiradi)".
- **Fixture API.** Names that start with "moderator" get the role. The fixture teacher's class has
  the course's first lesson, so its comments are the only ones a teacher may hide there. A signed-in
  user has a hidden reply of their own (second thread) and a hidden question
  (`…000000000320`). Every lesson has one seeded comment.

Tests (`web.spec.ts`, "community forum", 8):

- a moderator hides a reply, an article comment and the thread;
- a teacher sees no "Yashirish" in the forum, on an article or on another lesson, and hides the
  comment on their class's lesson;
- the author's view of a hidden reply and a hidden question;
- signed out: the hidden question is a 404 and the hidden reply is not listed.

Mutations caught (4 of 4): teachers forum-wide as before, a teacher on every lesson without asking
core-api, own hidden comments not marked, and a hidden thread that keeps its reply form.

**Running stack** (kubesec-deploy on Podman, `e2e/stack/community.spec.ts`, 3 tests):

- a learner asks with a tag, another replies, and the asker's notification opens the thread;
- the seeded moderator (`moderator@kubesec.example`, new in kubesec-deploy) hides the reply. Its
  author sees it marked, the asker does not. The moderator then hides the question: its author
  gets the note and no reply form, and anyone else gets a 404;
- a teacher hides a comment on the lesson their new class has, and sees no "Yashirish" on the
  course's quiz;
- the admin app gives a new learner "Moderator". The person's next sign-in asks them to set up a
  one-time code, because the role holds `staff`.

The run found one product bug, in the admin app. After "Rollarni saqlash" nothing said the roles
were saved. The save revalidates the page, and the form was keyed by the roles it showed, so it was
mounted afresh and lost its "Saqlandi". The key is gone. The fixture admin test now expects
"Saqlandi" and still-ticked boxes; it failed before the fix. The other failures of the first runs
were in the new test itself:

- the toast text is also in the toast region's live announcement;
- the course select's `<label>` wraps the select, so its label text includes the chosen option;
- the quiz page has a second button that matches "Yuborish";
- the stack keeps classes from earlier runs, so the negative check moved to the quiz, which no
  stack test assigns.

The stack specs share `e2e/stack/people.ts` (register a learner, sign a seeded staff login in to
web or admin).

## Step 13 bug fixes: the studio route, route parameters, billing off (2026-12-20)

Found on the owner's local stack: `/live/studio` crashed, and core-api logged checkout calls on a
stack without payments.

- **`/live/studio` is a page now.** It was a link target with no route of its own, so it reached
  `/live/[id]` with `id = "studio"`; core-api answered 400 and `generateMetadata` threw. The new
  page sends a guest to sign in (the proxy protects `/live/studio`), shows a learner a "403" view
  in the 404 board's layout ("Bu sahifaga ruxsatingiz yoʻq", a link to "Jonli darslar"), and sends
  a teacher or administrator to the studio of their lesson on air, else their next scheduled one.
  With none, an empty state links to scheduling. `canHostLive` (`lib/roles.ts`) is the teacher
  realm role or `AUTH_ADMIN_ROLE`. The only link to a studio is the class page's, to
  `/live/{id}/studio`; the boards have no other. `forbidden()` is not used: in Next 16.5 it still
  needs `experimental.authInterrupts`.
- **Every `[id]`, `[slug]` and code parameter is checked before the API is called,** in the page
  and in `generateMetadata` (`lib/params.ts`: `uuidParam`, `slugParam` with catalog's slug rule,
  `codeParam`). A value that cannot name anything is the not-found page, never a 500. Query
  parameters used as ids (`?attempt=`, the admin's `?course=`) get the same check; the CSV and
  export file routes answer 404.
- **Broken percent escapes** (`/courses/%E0%A4%A`) made Next itself answer 500 before any app code.
  Both proxies now rewrite such paths to the not-found page (`isDecodable`). Admin rewrites to
  `/not-found`, which its catch-all turns into the panel's not-found page.
- **Fixture API.** Like core-api, it answers 400 "bad-request" to an `id`, `qid` or `*_id` path
  parameter that is not a UUID, so a missing check fails the browser suite as it failed on the
  stack.
- **Tests** (`e2e/tests/routes.spec.ts`, project `routes`): the studio as teacher, learner and
  guest; `/live/not-a-uuid`; bad parameters per route; and a walk over every navigation link,
  menus included, as guest, learner, teacher, moderator and administrator in web and as
  administrator in admin, failing on any 5xx or error screen. Six of its tests failed on the old
  build.
- **Billing is a switch, off by default** (core-api D-118). `KUBESEC_BILLING_ENABLED` is read on
  the server at request time (`lib/billing.ts`); only `"true"` turns it on. Off: `/checkout` and
  `/checkout/{order}` are 404 (page and metadata), `startCheckout` refuses before calling the API,
  and the Pro card on the pricing page says "Bogʻlanish" and links to About, as Team does. Prices,
  Settings' subscription and payment history stay: those API routes only read. The caller found
  was `startCheckout`, used only by the checkout form.
- **Billing tests.** The fixture suite starts the web build twice: port 3100 with billing on (the
  checkout test), port 3102 without (project `billing-off`). Playwright starts web servers one
  after another, each when the previous answers, so the second's copy of the static files cannot
  race the first. The fixture API counts checkout calls per user (`/e2e/checkouts`). The checkout
  test expects 2, and `billing-off.spec.ts` expects 0 after walking the learner's pages, with no
  link to `/checkout` on any of them. Run against the billing-on server, it fails.

## Step 13: labs (W4, 2026-12-20)

The lab screens on the step 13 contract (backend D-119 to D-128): the lesson's lab, the
playgrounds, and the admin's labs and template editor. Entries are numbered D-W4.n.

### D-W4.1 — The lab page follows the session; "Bajardim" is gone

DECISION (2026-12-20, step 13 W4) — `/learn/[course]/lab/[lab]` loads the lesson's content (files,
hint) and `GET /lessons/{id}/labs`; the card's tasks and checks replace the content's steps with
commands. Without a published template the terminal's place says "Bu lab hali tayyor emas". The
"report as done" button is removed: a lab lesson is verified only by a passed session (D-119,
closing D-22 for labs). The state comes from the session: start card, queue with position and
ETA, provisioning steps (`session.provisioning`), terminal (usable states), checking, failed with
each check's message, passed, error with its code and a retry, and the end (stopped, expired,
paused, admin) with "Qayta boshlash". Inputs of `answer` checks are part of their task and go with
the run (`CheckRequest.answers`, trimmed, empty ones left out).
— Why: the brief grades outcomes, never commands; the board's states map one to one onto
`SessionState`. — Reverse: `components/labs/lab-workspace.tsx` and `lab-parts.tsx`.

### D-W4.2 — Session events reach the browser through a route handler of the web server

DECISION (2026-12-20, step 13 W4) — `GET /labs/sessions/{id}/events` (web) asks core-api's
stream with the access token and passes it on unbuffered (`cache-control: no-transform`, so the
server's compression does not hold it back; `x-accel-buffering: no`); the browser's disconnect
aborts the upstream request. It sits outside `/api/`, so the proxy keeps the token fresh when
EventSource reconnects. The page listens to every event kind and renders the newest session as
it is (D-123); a stream that failed for good (an error status) is opened again after 3 s. A check
run arrives from the action and from the stream in either order: the one that got further wins.
— Why: EventSource sends no headers and the token never reaches the browser. Sources (read
2026-12-20): the HTML standard's server-sent events
(https://html.spec.whatwg.org/multipage/server-sent-events.html): an `event:` field dispatches an
event of that type (not `message`), a non-200 status or another content type fails the
connection for good (`CLOSED`, no reconnect), a network error reconnects with `Last-Event-ID`;
the `compression` middleware never compresses a response with `Cache-Control: no-transform` and
does not suit SSE otherwise (https://github.com/expressjs/compression); Next.js gzips with
`next start` and its standalone server (https://nextjs.org/docs/app/api-reference/config/next-config-js/compress).
The labs browser tests receive every event live through the standalone server.
— Reverse: `app/labs/sessions/[id]/events/route.ts`, `lib/lab-session.ts`.

### D-W4.3 — The terminal: a ticket per connection, an adapter over WebSocket

DECISION (2026-12-20, step 13 W4) — Every connection takes a fresh ticket (Server Action
`labTerminalTicket`). `lib/lab-terminal.ts` turns the gateway's socket into the terminal
component's socket: binary frames decoded as one UTF-8 stream, keystrokes sent as bytes, JSON
control messages; the size (clamped to 10–500 × 5–200) and input wait for `ready`; `ping` every
25 s. `XtermTerminal` tells the socket its size (`resize?`, new in `@kubesec/ui/terminal`). Close
codes: 4401, 1001 and 1006 reconnect by themselves up to five times (1, 2, 3 s apart, "Qayta
ulanmoqda… (n/5)"); 4408 idle, 4409 replaced, 4403 and 1011 say why and offer "Qayta ulanish";
4410 and 4404 say the session ended (its end shows through the events). `closing` shows a notice.
A reconnect starts a new xterm (the old scrollback is not kept).
— Why: D-124; a reload or a second tab always works (4409), so the old tab must not fight back.
— Reverse: `RECONNECTABLE` and `RETRIES` in `lib/lab-terminal.ts`, `components/labs/lab-terminal.tsx`.

### D-W4.4 — A passed lab: the D-127 text, a stop button, no extension

DECISION (2026-12-20, step 13 W4) — The passed card says "Lab bajarildi — 10 daqiqadan soʻng
yopiladi" (the contract's words in the app's Uzbek spelling, `ʻ` as `scripts/normalize-uz.mjs`
requires), the points, a link back, and "Labni toʻxtatish". The last-minutes card (from
`expiresAt`, the last 5 minutes) is not shown for a passed session, so no extension is offered;
other sessions get "Uzaytirish (+N daq)" while `extendsLeft > 0`. Each `expiring` event also
raises a toast. A `simulated` session shows a notice above the tasks.
— Why: D-127 and D-125. — Reverse: `LabStatusCards` in `components/labs/lab-parts.tsx`.

### D-W4.5 — Action errors keep the API's code and fall back on the status

DECISION (2026-12-20, step 13 W4) — `actionFailure` (api-client) maps codes it does not know by
the HTTP status (402, 403, 404, 409, 422, 429, 501, 503; 502 stays "internal" as before) and
keeps `code`. The lab actions show their own message per error (live session elsewhere, minutes
used up, paused or full queue, plan); `email-unverified` on start shows the confirm-email notice
in the terminal's place, as the page does when the lab's content answers 403.
— Why: the lab routes answer with codes the table did not have ("conflict" for every 409 would
hide the reason); the status is what the contract documents per route.
— Reverse: remove `STATUSES` in `packages/api-client/src/result.ts`.

### D-W4.6 — Fixture labs: timers, a control route and a fake terminal

DECISION (2026-12-20, step 13 W4) — `e2e/api/labs.ts` plays core-api, the orchestrator and the
checker: provisioning one step every 300 ms, checks one every 250 ms (the answer check passes
with `ERR-7Q2KD`, the others once the test says the environment is fixed), the event stream with
`id`/`event`/`data` and a keep-alive, extend, stop, tickets. `POST /e2e/labs?user=` moves a
user's live session (queue position, held provisioning, error, expiry, `expiresIn`, `solved`,
`simulated`). Names: "band…" queue, "tugagan…" used their minutes (429), "yangi…" unconfirmed
(403), "pro…" have Pro. The tests play the gateway with `page.routeWebSocket` (`fakeTerminal`).
— Why: every state must be reachable without timing luck; no server needed for the socket: a
routed WebSocket does not connect to any server unless `connectToServer()` is called, and the
route sends and receives strings or Buffers (https://playwright.dev/docs/api/class-websocketroute,
read 2026-12-20).
— Reverse: the control route is test-only and outside the API's paths.

### D-W4.7 — Steps still to come are `text-subtle`, not `text-disabled`

DECISION (2026-12-20, step 13 W4) — `LabConditions` draws "todo" items in `text-subtle`. axe
found `text-disabled` below 4.5:1 on the card once a held provisioning was tested at both widths.
— Why: WCAG 1.4.3; the step is information, not a disabled control. — Reverse: one class.

### D-W4.8 — The exam's terminal stays a sample

DECISION (2026-12-20, step 13 W4) — The exam screen keeps its sample shell (`lib/mock/shell.ts`,
only `examShell` now): the contract has no exam environment. The lab sample shell, the sample
session (`lib/mock/lab-session.ts`) and the old lab components are deleted; `/dev/states` draws
the lab states from sample sessions with the real components.
— Why: no API to connect it to. — Reverse: when exams get labs, give them a `LabWorkspace`.

### D-W4.20 — /play on real playgrounds

DECISION (2026-12-20, step 13 W4) — `/play` lists `GET /labs/playgrounds`: the type filter is the
playgrounds' categories (their kind's name when they have none), search and sort as before
("Yangilari" keeps the API's order: playgrounds carry no date), 12 to a page. A card is a button
that starts its playground and opens its session; Pro playgrounds carry a "Pro" mark, and the
API's refusal is said above the list. The hero's cluster card offers the Kubernetes playgrounds
as its choice (the board's "1 node / 3 node / HA" are such templates) and starts the chosen one;
the server card starts the first Linux playground. The CTF card keeps its sample (CTF API).
— Why: the board's start cards need templates to start; sizes are templates in the contract.
— Reverse: `components/play/play-hero.tsx`, `play-start.tsx`.

### D-W4.21 — A playground session has its own address, `/play/sessions/[id]`

DECISION (2026-12-20, step 13 W4) — The contract names `/play` and `/play/servers`; a started
playground needs a screen, so `/play/sessions/[id]` shows any session of the caller with the
lab's screen (`LabWorkspace`, without a lesson): breadcrumb "Amaliyot / title", back to
"Serverlarim". The id must be a UUID (else 404) and another user's session is 404, as the API.
Restarting an ended playground opens the new session's address.
— Why: a reload or a link from "Serverlarim" must find the session again.
— Reverse: one page file.

### D-W4.22 — "Serverlarim" are the learner's playground sessions

DECISION (2026-12-20, step 13 W4) — `/play/servers` reads `GET /me/labs/sessions` and keeps
`purpose: playground`: the live ones, then the latest 10 that ended, each with its kind, state,
its end or expiry time, and "Ochish". Without any, an empty state links to `/play`.
— Why: the contract's meaning of the route ("the learner's playground sessions").
— Reverse: `app/(app)/play/servers/page.tsx`.

### D-W4.10 — Admin labs: /labs keeps the AdminLabs board, the full session list is /labs/sessions

DECISION (2026-12-20, step 13 W4) — `/labs` shows the board's pools (capacity bar; "Yuklama yuqori"
from 70 % of capacity, "Nosoz" when unhealthy), the templates table (title links to the editor,
"MANIFEST" is `id · vN`, median minutes and pass rate or "—"), "Faol sessiyalar" with a stop button
per session (confirm dialog, reason `admin`), plus what the brief adds: sessions by state, the kill
switch (pausing asks first; opening again does not) and the limits form (all six numbers, at least
1, `paused` kept). `GET /admin/labs/sessions` (newest first, 200) is its own page, `/labs/sessions`,
with stop for live sessions. The overview home shows the pools from `GET /admin/labs` (left out when
it answers nothing) and fills "FAOL LAB SESSIYALARI" from the sum of `sessionsByState` while
`/admin/overview` sends `labSessions: null`.
— Why: one page with both lists would show two stop buttons for the same session; the board draws
only live sessions. 70 % is the board's amber bar (72 %), not a measured threshold.
— Reverse: move the table onto `/labs` with a tab, change `HIGH` in `labs/page.tsx`.

### D-W4.11 — The template editor is a YAML editor with line-anchored errors

DECISION (2026-12-20, step 13 W4) — `/labs/templates/new` and `/labs/templates/[id]` edit the YAML
itself (line numbers in a gutter, error lines in red), not the board's structured form. "Tekshirish"
calls `POST …/templates/validate`; each error shows "N-qator, M-ustun", its message and JSON
pointer, and clicking it selects that line. Saving validates first and saves only valid YAML
(create → `/labs/templates/<id>`; save → the next version, a draft), because the save's 422 is a
plain problem without the line list. A new template starts from a small valid `k8s` lab (the shape
of `netpol-default-deny`). The id parameter is checked against the schema's id rule and `?version=`
must be a positive whole number, else the not-found page. Answers that come back after the text
changed are dropped.
— Why: D-120 makes the YAML the stored format and the schema strict; a form would duplicate the
schema and hide fields the form does not know. The board's fields are all in the YAML.
— Reverse: a form can generate the YAML and keep this editor as its "advanced" tab.

### D-W4.12 — Status moves and test runs follow the contract

DECISION (2026-12-20, step 13 W4) — The page offers only the moves of the contract (draft →
testing | published, testing → published | draft, published → disabled, disabled → published);
publishing and disabling ask first (publishing replaces the published version). "Sinov sessiyasini
boshlash" starts a test run of the shown version (disabled versions cannot), shows the session's
state, id and time ("Oxirgi sinov"), and the API's refusal (409 live session, 503 paused) as the
form error.
— Why: the contract's rules; asking first where the change reaches learners.
— Reverse: `MOVES` in `components/labs/template-status.tsx`.

### D-W4.13 — Fixture: admin lab settings and templates per administrator

DECISION (2026-12-20, step 13 W4) — In `e2e/api/labs-admin.ts` each administrator has a copy of the
templates (YAML sources made from the lab fixture's templates, one `testing` template) and of the
settings; that admin's test runs obey its kill switch. Sessions are the lab fixture's, shared, so
tests look for their own learner's session (started through the fixture API with a token whose
`sub` names a new learner). The validator reports the cases the tests need with line, column and
path (missing fields, a bad id, a `kind` that is not `k8s`/`linux`, tabs). The fixture router lets
template ids (names, not UUIDs) through its UUID rule for path ids.
— Why: browser tests run in parallel; a global kill switch would make other tests' starts answer 503.
— Reverse: point the handlers at `labSettings` in `e2e/api/labs.ts`.

### D-W4.23 — A lab refusal says its own reason (backend D-165)

DECISION (2026-12-20, step 13 follow-up) — The lab screens show one Uzbek text per code the API
sends. `apps/web/lib/lab-errors.ts` maps every refusal code (`LabProblemCode`, plus
`email-unverified`) to `lab.errors.codes.*` and every session `errorCode` (`LabErrorCode`,
`LAB-RUNTIME`…) to `lab.error.codes.*`; both tables are `satisfies Record<code, key>` over the
generated schema, so a code core-api adds does not compile until it has a text. Lookup order: the
code's text, then the action's text for the status (`errors.start.unavailable`…, D-W4.5), then
the action's `other`. The error card says the code's reason, then "Xato kodi: … Bu sizning
xatoyingiz emas."; an unknown code shows the code alone. The terminal names a refused ticket's
reason (`lab-terminal-rate-limit`: "Terminalga juda koʻp ulanish…", with the reconnect button).
The admin app's `FormError` looks up the five codes an administrator meets (template exists,
status move, live session, queue full, paused) in `errors.codes`, then the status. The fixture
API sends core-api's codes; a learner named "navbat…" finds the queue full.
— Why: the owner's request; 503 meant "paused" or "queue full" and 409 meant four things.
— Reverse: drop the code lookups; the status texts remain.

## Step 15: the learners' lab catalogue (2026-12-21)

The brief asks for the page "exactly as the new Labs design board". That board was not found (see
backend D-191 for where it was looked for), so the page follows the brief in the v2.3 design system:
the Playgrounds board's hero, tab strip and cards, and the Dashboard board's stat tiles. Compare it
with the board once the board is available.

### D-15.1 — /play is the catalogue; the playgrounds move to /play/free

DECISION (2026-12-21) — The strip under the hero has three tabs:

- "Topshiriqli lablar": `/play`, the default;
- "Erkin muhitlar": `/play/free`, the former `/play`;
- "CTF arena": `/ctf`, its own section.

Under "Erkin muhitlar" a segmented nav switches between "Barcha muhitlar" (`/play/free`) and
"Serverlarim" (`/play/servers`); these were the Playgrounds board's two tabs. The header's
"Amaliyot" menu lists the same three pages. A session page goes back to "Serverlarim" for a
playground and to the catalogue for anything else. `e2e/routes.json` gives the Playgrounds design
to `/play/free`; `/play` has no design to compare with.
— Why: the brief names the three tabs and makes the labs the default.
— Reverse: point `routes.play` back at the playgrounds page and drop `/play/free`.

### D-15.2 — Filters live in the address, written with `history.replaceState(null, …)`

DECISION (2026-12-21) — The search (`q`, at most 100 characters), difficulty, status and track are
query parameters, so a filtered view survives a reload and can be shared. An unknown value counts
as no filter.

- One request (`GET /labs/catalogue`) sends every lab, so filtering happens in the browser. The
  address changes with `history.replaceState`, which Next's `useSearchParams` follows without a
  server round trip. The first argument must be `null`: Next adds its own state, and it ignores a
  call that already carries that state (`app-router.js`, `data.__NA`). The browser tests caught
  this.
- The search box answers each key at once; the address follows 300 ms after the last key. Back
  and Forward set the box from the address.
- A track shows four cards, then "Hammasi (N)" / "Kamroq koʻrsatish" (`aria-expanded`). A chosen
  track shows all its labs without the toggle.
- "Tez orada" belongs to the whole catalogue, so a filtered view hides it.
- Starting or stopping a lab does not revalidate `/play`. The page renders on each request, so it
  is current whenever it opens. When those actions revalidated it, the page the learner was on
  rendered again: after a stop, the lesson's lab page fell back to its start card (labs.spec "lab
  states" failed at both widths), and web.spec's overlays test became flaky. Without it, both
  pass.

— Why: filtering 50 labs on the server would cost a request per click. Replacing history entries
keeps Back for leaving the page.
— Reverse: use `router.replace` (a server request per change).

### D-15.3 — Card buttons follow the learner's status; names say which lab

DECISION (2026-12-21) — Each status has one button:

- "Yangi": "Boshlash", the gradient CTA;
- "Jarayonda": "Davom etish", the white pill. It links to the live session when there is one;
  otherwise it starts a new session.
- "Bajarildi": "Qayta ishlash", outline; the status badge shows "✓ Bajarildi".
- A lab above the learner's plan: "Tariflarni koʻrish", linking to `/pricing`.

A refusal (daily limit, another live session, plan) shows under the card as its `role=alert`
text (D-W4.23). Buttons and links carry `aria-label` "Boshlash: <lab>", whose visible text starts
the name. A visually hidden suffix was not used: Chrome joins it with a space ("Boshlash : …").
— Why: many cards share one verb, and a screen reader's list of buttons must tell them apart.
— Reverse: drop the `aria-label`s.

### D-15.4 — Stats, banner and motion

DECISION (2026-12-21) — The motion follows step 11's rules:

- the four stat tiles enter with `Stagger`, and their numbers use `CountUp` (the server renders
  the final value);
- the minutes tile's bar shows the minutes used today, and turns warning-coloured at 0;
- the live-session banner rises with `motion-up`, and its dot pulses three times
  (`motion-pulse`);
- its countdown runs each second, with the browser's clock (`suppressHydrationWarning`);
- filtered cards move with `useFlip` (`data-flip` on each card);
- "Tez orada" appears with `Reveal`.

Only transform and opacity move. With reduced motion nothing moves, and nothing runs longer than
5 s (`catalogue.spec.ts`).
— Reverse: remove the primitives; the content does not depend on them.

### D-15.5 — Fixture: nine catalogue labs, awards, minutes

DECISION (2026-12-21) — `e2e/api/labs.ts` answers `GET /labs/catalogue` with backend D-191's
rules:

- labs: pss-fix-privileged, plus eight catalogue-only labs that the admin fixture does not list:
  Bash 1, Kubernetes asoslari 6 (one Pro), Kubernetes xavfsizligi 1 more;
- status from the user's lesson and catalogue sessions;
- `monthPoints` from the first passes (20/30/50);
- the minutes left from the sessions' time since `ready` ("tugagan…" has 0);
- the course link for the track that holds the fixture course's lab.

Catalogue labs start without a lesson (purpose `catalogue`), and they pass when the test marks
them solved.
— Reverse: drop `catalogueTemplates` and the route.

### D-16.1 — /play follows the v2.4 Labs board

DECISION (2026-12-21) — The catalogue (D-15.1–D-15.4) takes the v2.4 board's layout. The lab
titles and numbers on the board are samples, so the page keeps the API's data, and a lab's points
stay backend D-192's 20/30/50.

- **Hero.** It shows:
  - "Amaliyot" and the board's subtitle;
  - four tiles with captions:
    - labs passed of all labs;
    - sessions in progress;
    - KUBE from labs in all, with this month's share ("shu oyda +N", backend D-193 `points`);
    - lab minutes left today.

  The minutes tile no longer has its bar (D-15.4), because the board shows a caption there. The
  tab strip sits at the hero's foot, on /play and on /play/free. The tabs are left-aligned, 32 px
  apart, in sentence case, with a blue line under the chosen one.

- **Banner.** The live session sits below the tabs, above the filters. It shows the lab's track
  and "x / y shart bajarildi", the passed checks of all the session's checks.
- **Filters.**
  - The search box grows first (280 px basis).
  - Difficulty uses blue pills (`SegmentedControl` variant `brand`). The row does not scroll: its
    four labels fit at 390 px, and a scrolling track would clip the 34 px pills' 44 px hit area.
  - The track chips (variant `track`) scroll sideways at 390 px.
- **Track sections.**
  - On the left: a 44 px icon tile and a 120 px bar in the track's colour (`track-style.ts`).
  - On the right: the course link and "Hammasi (N)" / "Qisqartirish".
  - The sections have no description, as on the board, and their messages are removed.
- **Cards.** Each card shows:
  - the difficulty pill and the environment;
  - the title (17 px) and the description;
  - the minutes and "★ N ball";
  - a divider, then the status as coloured text;
  - the button that fits the status: light "Boshlash", gradient "Davom etish", outline "Qayta
    yechish".

  A card in progress has an amber edge.

- **Tokens.** The board's raw values become tokens instead of arbitrary classes:
  - `bg.violetSoft`, `bg.sunken` and `text.violet` (the OpenTofu track and the "Tez orada" tiles);
  - `gradient.labs.session` (the banner);
  - `shadow.liveDot` and `shadow.cardEdge`.

  `ProgressBar` takes a `fillClassName` for the track colours.

— Why: the board.
— Reverse: revert the step-16 frontend commit. The API fields can stay.

### D-16.2 — Where /play departs from the board

DECISION (2026-12-21) — The page departs from the board in four places:

- **No promise of a notification.** Under "Tez orada" the board says "Tayyor boʻlishi bilan sizga
  xabar beramiz", but nothing sends such a message. The text says instead that the labs are being
  prepared. When every waiting track needs a Linux machine, it says that instead.
- **No "0 ta lab".** "[N] ta lab tayyorlanmoqda" counts the track's unpublished labs (backend
  D-193 `preparing`). A track with none says "Lablar rejalashtirilmoqda".
- **Track colours.** The board gives colours to five tracks with labs and five coming tracks.
  Our ten tracks take those pairs. Containers and Kubernetes share the blue, and Bash and Tarmoq
  share the green.
- **Hit areas.** The 34–38 px pills and the 36 px card buttons keep their size on screen, and
  `touch-target` grows their hit area to 44 px.

— Why: a page must not promise what the product does not do. The 44 px hit area is the rule in
"Mobile" above.
— Reverse: add the sentence back when notifications exist.

### D-16.3 — The dashboard heatmap follows the v2.4 Dashboard board

DECISION (2026-12-21) — The heatmap changes in these ways:

- the title is "FAOLLIK · 3 OY", with "[N] faol kun" on its right (the days in the grid with any
  activity);
- the day column is 22 px wide and the labels are 10 px;
- under the grid sit "Seriya: **N kun**" (11 px) and a legend of 10 px squares;
- the link "Toʻliq yillik faollik ›" is 12 px semibold;
- the month names are "Okt", "Noy", "Dek", no longer in capitals;
- the days after today are empty squares, so the grid is always 13 × 7 (they were hidden).

The weeks still start on Monday, like the API's weeks and the streak. So Du, Cho and Ju name the
1st, 3rd and 5th rows. The board's grid starts on Sunday, so on the board each of these labels is
one row lower.
— Why: Uzbekistan's week starts on Monday.
— Reverse: rotate the rows and move the labels down one row.

### D-17.1 — The wordmark's ".uz" is green, as the v2.4 Logo board draws it

DECISION (2026-12-21, the owner's answer) — ".uz" in "KubeSec.uz" takes the v2.4 Logo board's
colours. This replaces "blue `#60A5FA` everywhere" of 2026-12-18.

- **Dark surface:** "KubeSec" `#F9FAFB`, ".uz" `#10D47A` (`text-green`).
- **Light surface:** "KubeSec" `#07090F`, ".uz" `#078A57` (new token `color.text.greenOnLight`,
  `text-green-on-light`).

`Wordmark` and `Logo` take `surface`, which is `dark` by default. Every screen of web, admin and
the sign-in theme is dark, so all of them show `#10D47A`. `/ui` shows the light version on a
white panel.

The sign-in theme's e-mails are dark too: `template.ftl` draws them on `#07090F`, with
`color-scheme: dark`. So their wordmark also takes `#10D47A`, not the light-background
`#078A57`. The owner's brief expected e-mails on white; if they become white, the wordmark there
takes `#078A57` and "KubeSec" `#07090F`. (They did, the same day: D-18.2.)

The wordmark's colour is checked:

- in the browser, on the web header and on the admin sign-in card;
- in a unit test of the e-mail frame.

— Why: the owner's decision; the v2.4 notes call the Auth board's blue outdated.
— Reverse: set the two `WORDMARK_TONE` entries and the e-mail's span back to `text-accent` /
`#60A5FA`.

### D-18.1 — Images: one admin image for every address, warm build caches, the theme from CI

DECISION (2026-12-21, step 18; backend D-194 to D-196) — Builds of web, admin and the sign-in
theme get faster, and CI's images can serve the local stack.

- **admin reads the public site's address at run time.** `webUrl()` reads `KUBESEC_WEB_URL` on the
  server for each request; `NEXT_PUBLIC_WEB_URL`, which was built into the bundle, is gone. Its two
  callers are server pages. So one admin image works for every address, and kubesec-deploy can use
  the image CI built.
- **Dockerfile.**
  - `ARG APP` comes after `pnpm install`, so web and admin share the install layer (admin's image
    then takes 27 s after web's).
  - Each app's `.next/cache` is a cache mount (`kubesec-next-web`, `kubesec-next-admin`): Next.js
    16.5 keeps Turbopack's build cache there, and a container build otherwise starts cold. After a
    one-line change in a web page the image builds in 18 s ("Compiled successfully in 1391ms").
  - The runtime image records its `NEXT_PUBLIC_*` build arguments as `uz.kubesec.build-arg.*`
    labels; kubesec-deploy uses a CI image only when they match. `NEXT_PUBLIC_USE_MOCKS` defaults
    to `false` (it was empty, which the app read the same way).
- **CI** pushes `auth-theme` too, and tags every image with the full commit SHA besides
  `sha-<short>`; kubesec-deploy's `make up` pulls by it.

— Why: the owner's brief (local builds of about 30 minutes; images from CI for unchanged commits).
— Reverse: read `NEXT_PUBLIC_WEB_URL` in `lib/web.ts` and pass it as a build argument again; move
`ARG APP` back above the install; drop the cache mounts, the labels and the CI changes.

### D-18.2 — The sign-in e-mails are white, with the light wordmark

DECISION (2026-12-21, the owner's answer) — The e-mails of the sign-in theme (`template.ftl`) are
white. This replaces the dark e-mails of D-17.1.

- **Wordmark:** the v2.4 Logo board's light version, "KubeSec" `#07090F` and ".uz" `#078A57`.
- **Page and card:** the page and the card are `#FFFFFF`; the card has a `#E5E7EB` border.
- **Text:** headings are `#07090F`, body text `#4B5563`, the small print `#6B7280`, and links
  `#2563EB`.
- **Button:** the design's `gradient.cta` (`#60A5FA` to `#34D399`) with `#07090F` text.
- **Colour scheme:** `color-scheme: light`.

Each colour is a design token, and a unit test checks that. Contrast on white: body text 7.6:1,
small print 4.8:1, links 5.2:1. The ".uz" is 4.4:1, which passes for text this large (22 px bold
needs 3:1). The button's text has at least 8:1 on the light gradient. On the earlier
`#2563EB` → `#10D47A` gradient it had 3.9:1.

All six e-mails were checked in Mailpit, sent by Keycloak 26.8.2 with this theme:

- the address confirmation;
- the four kinds of action e-mail;
- the password reset from the sign-in page.

The browser showed the page `rgb(255, 255, 255)`, "KubeSec" `rgb(7, 9, 15)` and ".uz"
`rgb(7, 138, 87)`.

The same check found a fault older than this change. When an action e-mail asked for anything
other than the e-mail or the password, for example two-factor setup, the HTML part read
"markupOutput(format=HTML, markup=…)" instead of the action's name. Under HTML auto-escaping,
FreeMarker's `<#assign names>…</#assign>` captures markup, and `msg()` prints that value's debug
form. `executeActions.ftl` now builds a plain string with
`actions?map(action -> msg("requiredAction." + action))?join(", ")`; FreeMarker 2.3.35 is in
Keycloak 26.8.2. A unit test rejects such captures in the HTML e-mails. The plain-text part was
right, and uses the same expression now.

— Why: the owner's answer; e-mails are read on white more often than on dark.
— Reverse: put the D-17.1 colours back in `template.ftl` (page `#07090F`, card `#11151F`, ".uz"
`#10D47A`) and in `test/email.test.ts`.

### D-18.3 — `next dev` writes no AGENTS.md

DECISION (2026-12-21, the owner's answer) — web and admin set `agentRules: false` and
`experimental.agentUpgrade: false` in `next.config.ts`.

Next.js 16.5 writes two managed blocks into `AGENTS.md` on every `next dev` start:

- the docs block, which `agentRules` controls;
- the upgrade-reminder block, which `experimental.agentUpgrade` controls (default `security`).

So `agentRules: false` alone still left `AGENTS.md` behind, holding the upgrade block (measured).
Its reference page says so: "To prevent `next dev` from creating any managed blocks, also set
`experimental.agentUpgrade: false`" (`node_modules/next/dist/docs/app/api-reference/config/
next-config-js/agentRules.md` and `agentUpgrade.md`). With both options off:

- `next dev` in web created no file;
- in admin, a leftover `AGENTS.md` was removed on start ("Removed upgrade instructions from
  AGENTS.md").

Turning `agentUpgrade` off also stops Next's upgrade and security reminders during `next dev` and
`next build`. Dependabot and the Trivy scan in CI still report vulnerable versions.

— Why: the owner's answer; generated files should not show up as changes in the repository.
— Reverse: remove the two keys; `next dev` writes `AGENTS.md` again.

### D-18.4 — The final images carry Node without npm, corepack or yarn; the base is pinned by digest

DECISION (2026-12-22, the owner's answer after CI run #19) — The images `web`, `admin` and
`auth-theme` start from a stage `node-runtime`. It is the Node image with npm, npx, corepack and
yarn deleted. The build stages keep them. The Node image is pinned by digest in the Dockerfile
(`node:22.24.0-alpine@sha256:83d923b3…`) and in `.gitlab-ci.yml`.

**What failed.** Trivy 0.70.0 (the version trivy-action v0.36.0 installs; DB of 2026-12-21)
finds the same single CRITICAL in all three images of `eb45a76`:

| Package     | Installed | Fixed        | Vulnerability   | Where                                                                              | Layer                                                                            |
| ----------- | --------- | ------------ | --------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| cross-spawn | 7.0.6     | 7.1.0, 6.0.7 | CVE-2026-137199 | `/usr/local/lib/node_modules/npm/node_modules/cross-spawn` (npm 10.9.9's own copy) | the base image's 2nd layer (`45c08a342abe`, the step that installs Node and npm) |

The app layers add no finding of their own. Each image had 1 CRITICAL and 37 HIGH. The HIGH
findings are mostly npm's bundled `tar`, `brace-expansion` and `pacote`, and `busybox` in Alpine.

**Why not a newer base image.**

- 22.24.0 is the newest Node 22 tag, and its image is unchanged since 2026-12-16 (same digest
  when pulled on 2026-12-21).
- Node 24.24.0 and 26.15.1 have no CRITICAL: npm 11.21.3 bundles no cross-spawn. A Node major is
  a planned task, though (see "Dependabot: minor and patch only"), and the owner chose to stay on
  Node 22.

**After.** The three images have no CRITICAL and 3 HIGH each: `busybox`, `busybox-binsh` and
`ssl_client` 1.38.0-r9, fixed in Alpine's 1.38.0-r12. They come with the next rebuild of the Node
image, through Dependabot.

- The scan gate exits 0 on all three.
- CI's smoke tests pass: web `GET /` 200, admin 307 to `/signin`, the theme image copies its JAR.
- Inside the containers: `node v22.24.0`, and npm, corepack and yarn are absent.

Trivy reads the image as the container sees it: files deleted in a later layer are not reported
(checked with a test image). The deleted files still exist in the base image's lower layer, but
they are not in the container's file system.

— Why: the final images run only `node server.js` (web, admin) or `cp` (the theme), so their
package managers were unused code with known vulnerabilities.
— Reverse: base `auth-theme` and `runtime` on `${NODE_IMAGE}` again and drop the `node-runtime`
stage (the gate then fails while the Node 22 image bundles npm 10.9.9); remove the digest from the
two lines.

### D-18.5 — The CRITICAL gate no longer depends on code scanning

DECISION (2026-12-22, the owner's instruction after CI run #19) — The frontend's `scan` job works
like kubesec-backend's since `abf0a10` (2026-12-15):

- Trivy's report, then the CRITICAL gate, right after it.
- The SARIF report is always saved as the artifact `trivy-<image>` (14 days), also when the gate
  fails.
- The upload goes to a separate `code-scanning` job. It runs only when the repository variable
  `CODE_SCANNING_ENABLED` is `true`, and it is the only job with `security-events: write`.

The old job uploaded first and ran the gate after the upload. The repository is private, like
kubesec-backend, where the upload failed for lack of GitHub Code Security. So the job stopped at
the upload, and the gate never ran. That hid the CRITICAL of D-18.4. The logs of run #19 could
not be read from here (no `gh`, private repository), so the failing step is inferred from the
workflow and the backend's identical failure.

— Why: the security gate must run whether or not code scanning is available.
— Reverse: move the upload back into `scan`, before the gate, with `security-events: write`.

### D-19.1 — Three languages: next-intl, the language in web's address, a cookie in admin

DECISION (2026-12-22, step 19, brief "Three languages, phase 1") — Uzbek in Latin script (`uz`,
the default and the source of meaning), Russian (`ru`), English (`en`). No Uzbek Cyrillic.

- **Library: next-intl stays** (4.17.2 in both apps). It is built for the App Router: messages in
  Server Components (`getTranslations`), routing with a locale prefix in `proxy.ts`, locale-aware
  `Link`, `redirect` and `usePathname` (`createNavigation`), ICU messages (plural, select,
  selectordinal, rich text), keys typed through `AppConfig` (`Locale`, `Messages`, `Formats`), and
  formatters with a time zone set in `getRequestConfig`. Sources, read 2026-12-22:
  [routing setup](https://next-intl.dev/docs/routing/setup),
  [configuration](https://next-intl.dev/docs/routing/configuration),
  [middleware](https://next-intl.dev/docs/routing/middleware),
  [navigation](https://next-intl.dev/docs/routing/navigation),
  [TypeScript](https://next-intl.dev/docs/workflows/typescript),
  [request configuration](https://next-intl.dev/docs/usage/configuration),
  [translations](https://next-intl.dev/docs/usage/translations),
  [dates and times](https://next-intl.dev/docs/usage/dates-times),
  [metadata](https://next-intl.dev/docs/environments/actions-metadata-route-handlers).
  Not chosen: another library (react-i18next, Lingui). It would mean rewriting the call sites of
  1,269 web and 671 admin keys, and next-intl already has ICU and typed keys.
- **Web: every page under `/uz`, `/ru` or `/en`** (`localePrefix: "always"`, the default). Each
  language has its own address with `hreflang` alternates, and a shared link opens in the
  language it was sent in. With `as-needed`, Uzbek addresses would have a different shape from
  the others. `/` and unprefixed paths redirect in this order: the signed-in user's profile,
  then the `NEXT_LOCALE` cookie (one year), then `Accept-Language`, then `uz`. next-intl's own
  order is the prefix, then the cookie, then `Accept-Language`, then the default
  ([middleware](https://next-intl.dev/docs/routing/middleware)). Ours puts the profile first.
- **Admin: the `NEXT_LOCALE` cookie, no prefix.** Admin pages are not indexed or shared outside
  the team, so prefixes and `hreflang` would gain nothing, and they would change every admin
  route and its tests. The order is the profile, then the cookie, then `Accept-Language`, then
  `uz`.
- **One package, `@kubesec/i18n`**, for web, admin and the browser tests. It holds the
  languages, the cookie, `Asia/Tashkent`, the language names
  ("Oʻzbekcha / Русский / English"), the formatters and the checks. Formats:
  - Dates are `21.12.2026` in uz and ru, `21/12/2026` in en (en-GB). Intl writes `21/12/2026`
    for `uz-Latn-UZ`, while the design uses dots, so Uzbek dates are built from
    `formatToParts`.
  - Money is "149 000 soʻm", "149 000 сум" and "UZS 149,000". Intl writes "UZS" in Russian; the
    glossary says «сум».
- **The API client sends `Accept-Language`** with the page's language (`createApi({ getLocale })`).
  The backend answers problems in it, and a new profile starts with it (backend D-198).
- **Terms**: [i18n-glossary.md](i18n-glossary.md). Russian and English are machine drafts until
  a person has read `docs/i18n-review-ru.md` and `docs/i18n-review-en.md`
  (`pnpm i18n:review`).

— Why: the brief asks for the language in web's address and leaves admin's open. One shared
package keeps web, admin and the tests on the same languages and formats.
— Reverse: `localePrefix: "never"` in web's routing returns to the cookie alone. Pages stay under
`[locale]` and the cookie keeps working.

### D-19.2 — A catalogue with a missing key fails the build

DECISION (2026-12-22, step 19) — `pnpm i18n:check` (`packages/i18n/src/cli/check-messages.ts`)
runs in each app's build and tests. It fails when:

- a key of `uz.json` is missing from `ru.json` or `en.json`, or a translation has a key that
  Uzbek does not;
- a value is empty or not a string (lists are checked item by item, as `a.b.0`);
- a message is not valid ICU (every plural and select needs `other`);
- a message's arguments or tags differ from Uzbek's;
- a plural lacks a form its language needs: `one`, `few`, `many` and `other` in Russian, `one`
  and `other` in English, `other` in Uzbek.

It parses with `@formatjs/icu-messageformat-parser` 3.5.23. next-intl formats with the same
version, through use-intl → intl-messageformat 12.2.1. A message that passes the check
therefore also parses at run time.

— Why: the brief asks for the problem codes' guarantee: a gap fails the build, not the page.
— Reverse: drop `i18n:check` from the builds. next-intl then shows `namespace.key` for a missing
message.

### D-19.3 — Uzbek dates and numbers from fixed rules, the same on server and browser

DECISION (2026-12-22, step 19) — `@kubesec/i18n` writes Uzbek dates, months, relative times,
sums and percents from fixed rules, not from the runtime's Uzbek locale data:

- dates `21.12.2026`, `21-dekabr, 2026`, `dekabr, 2026`; relative `3 kun oldin`,
  `2 soatdan keyin`, `kecha`, `oʻtgan hafta`;
- numbers as Node's full ICU writes Uzbek (no-break space between groups, decimal comma, which
  equals Russian's), `42%`, `149 000 soʻm`.

The browser side of next-intl formats `{n, number}` in messages with the browser's
`Intl.NumberFormat`, and next-intl has no public hook for a formatter. So each app's root layout
renders `UzbekNumbers` (a client component), which calls `installUzbekNumbers()` once:
`Intl.NumberFormat` for an Uzbek tag and the decimal style is created as `ru-RU`. Every other
locale and style passes through unchanged, and `instanceof` and `supportedLocalesOf` keep
working (`packages/i18n/test/intl-uz.test.ts`).

— Why: Playwright's Chromium 160 says it supports `uz-Latn-UZ` but has no Uzbek data. It writes
`1,234,567.5`, `2026 M12 21` and `yesterday`, where Node writes `1 234 567,5`,
`21-dekabr, 2026` and `kecha`. The server and the browser rendered different texts, and React
failed hydration (#418) on `/uz/courses` (`1,5 soat` against `1.5 soat` from
`common.hours: "{n, number} soat"`), on checkout and on sign-in. Fixed rules give the same text
in every runtime. CLDR also writes ‘ (U+2018) in `o‘tgan`, and the glossary asks for ʻ (U+02BB).
— Reverse: delete the `UzbekNumbers` component and the Uzbek branches in `format.ts`, once every
browser we support ships Uzbek data.

### D-19.4 — Russian at 390 px: two pages changed

DECISION (2026-12-22, step 19) — The overflow tests at 390 px found two Russian pages wider than
the window. Both were fixed in the layout, and one text was shortened:

- `/about`: the 52 px heading cannot hold «безопасности» (369 px in a 342 px column). Below
  `sm` (640 px) it is now 40 px in every language (`max-sm:text-40`, as the video player's title
  does).
- `/pricing`: the team plan's price «По договорённости» set at 40 px is wider than its card. The
  Russian label is now «Договорная», the usual Russian price word for "by agreement" (Uzbek
  «Kelishuv asosida»). The price in `PricingCard` may also wrap (`break-words`), so a longer price
  breaks its line instead of widening the page.

— Why: the brief allows nothing to overflow at 390 px. The heading's smaller size is the phone
size for every language, so the three languages share one layout.
— Reverse: restore `text-52` and `«По договорённости»`; the a11y overflow tests then fail at
390 px in Russian.

### D-19.10 — Web pages under `[locale]`, the language from the address

DECISION (2026-12-22, step 19, worker W1) — Every page of web lives under `app/[locale]/` (route
groups kept); `app/[locale]/layout.tsx` is the root layout with `<html lang={locale}>` and
`generateStaticParams` for uz, ru and en. Route handlers stay outside: `api/`, `auth/start`,
`labs/sessions/[id]/events` and the gradebook CSV (`app/classes/[id]/gradebook.csv`).

- **Routing** (`i18n/routing.ts`): `defineRouting({ locales, defaultLocale: "uz", localePrefix:
"always", localeCookie: { name: "NEXT_LOCALE", maxAge: 31536000 }, alternateLinks: false })`.
  `alternateLinks` is off because the pages' metadata carries hreflang (D-19.13).
- **The request's language** (`i18n/request.ts`): an explicit `locale`
  (`getTranslations({ locale })`), else the `[locale]` segment through `next/root-params`, as
  next-intl's [root params post](https://next-intl.dev/blog/nextjs-root-params) shows (Next.js
  16.3+; `requestLocale` is marked deprecated in 4.17.2's types). Root params do not work in
  Server Actions and Route Handlers yet
  ([next/root-params](https://nextjs.org/docs/app/api-reference/functions/next-root-params),
  the same text in `node_modules/next/dist/docs`); there `requestLocale`, the language the proxy
  resolved for the request, stands in, so the API client and `redirect` work in every Server
  Action. An unknown segment value calls `notFound()`. Time zone `Asia/Tashkent`.
- **Not found** ([error files](https://next-intl.dev/docs/environments/error-files)):
  `[locale]/[...rest]/page.tsx` calls `notFound()`, so `/ru/unknown` shows the Russian 404 page;
  `app/global-not-found.tsx` (`experimental.globalNotFound`, Next.js
  [not-found](https://nextjs.org/docs/app/api-reference/file-conventions/not-found)) answers
  addresses outside the languages (`/api/…`, files) in Uzbek. An undecodable path is rewritten
  to `/<locale>/_not-found`.
- **proxy.ts**: the Auth.js session check stays as it was and calls next-intl's
  `createMiddleware(routing)` inside. Route handlers, `robots.txt` and `sitemap.xml` pass
  untouched (`isUnlocalized`). A signed-out visitor of a cabinet page goes to
  `/<locale>/login?callbackUrl=/<locale>/…`. `lib/routes.ts` keeps paths without a language;
  `localizedHref`, `splitLocale` and `isUnlocalized` are new, and `isProtected` takes the path
  without the prefix.

— Why: the brief asks for `/uz/…`, `/ru/…`, `/en/…`; the root layout per language gives the
right `lang` before any JavaScript.
— Reverse: move the pages back to `app/`, drop `[locale]` and the middleware call.

### D-19.11 — Links, redirects and routers keep the language

DECISION (2026-12-22, step 19, W1) — Web's `Link`, `redirect`, `useRouter` and `usePathname`
come from `i18n/navigation.ts` (`createNavigation(routing)`,
[navigation](https://next-intl.dev/docs/routing/navigation)): `href`s stay as in `lib/routes.ts`
and get the current prefix. `redirect` needs `{ href, locale }`; pages and Server Actions pass
`await getLocale()`. It is re-exported with an explicit type, so TypeScript knows the code after
it does not run.

- **packages/ui**: `NavigationProvider`, `AppLink` and `useAppPathname`. The kit's links (course
  cards, headers, footer, focus header, toast actions) render the app's `Link`, and the headers
  mark the current page from the app's pathname. Web passes next-intl's (`i18n/ui-navigation.tsx`);
  admin passes nothing and keeps `next/link` and `next/navigation`. `AppLink` is a Client
  Component, so the kit's Server Components can render it.
- **Kept on Next.js's own API on purpose**: the catalogue's `history.replaceState` (it needs the
  prefixed path), the payment provider's external redirect, `RouteProgress` (it compares real
  addresses), and `/auth/start` (a route handler without a prefix; `startHref` carries
  `locale` instead).
- `revalidatePath` in the Server Actions still names unprefixed paths. Every page is dynamic, and
  any `revalidatePath` call in an action makes Next.js render the current page again and drop the
  client cache (`pathWasRevalidated`), so the effect is the same. W6 owns those files.

— Why: one place adds the prefix; a hand-written `/ru` would miss pages.
— Reverse: import from `next/link` and `next/navigation` again; the proxy then redirects every
unprefixed link (one more hop, and the profile's language instead of the page's).

### D-19.12 — The profile's language reaches the proxy in its own cookie

DECISION (2026-12-22, step 19, W1) — `/` and unprefixed paths go to the signed-in user's profile
language, kept in the `kubesec-profile-locale` cookie (httpOnly, lax, one year); without a session
or that cookie, next-intl goes by `NEXT_LOCALE`, then `Accept-Language`, then uz. The cookie is
written in two places:

- after sign-in (`auth.ts`, Auth.js's callback route): GET `/api/v1/me/settings`. The first
  request (`GET /api/v1/me`, which creates a new profile) carries the language of the page the
  visitor came from (`NEXT_LOCALE`, else `Accept-Language`), so a new profile starts in it
  (backend D-198). Cookies set through `cookies()` in a Route Handler are merged into its
  response (Next.js `app-route` module);
- when the switcher saves a choice (D-19.14).

Not chosen: `NEXT_LOCALE` alone — next-intl rewrites it to the language of every page shown
(`syncCookie`), so a shared `/en/…` link would replace the profile's choice; the language in the
Auth.js session — it needs changes in `packages/auth` (the lead's) and a token update on every
change; an API call in the proxy — it needs the access token there and costs a request per
redirect. Limit: a change made on another device reaches this browser at its next sign-in or
switch.

— Why: the brief's order puts the saved preference first.
— Reverse: drop the cookie and its check in `proxy.ts`; next-intl's order remains.

### D-19.13 — hreflang, canonical and the sitemap

DECISION (2026-12-22, step 19, W1) — The root layout's `generateMetadata` gives every page
`metadataBase` (`AUTH_URL`, read at run time), the site's description (`home.lead`), its
canonical address and `alternates.languages` uz, ru, en and `x-default` → `/uz/…`
([metadata](https://next-intl.dev/docs/environments/actions-metadata-route-handlers)). The page's
path without the prefix comes from `proxy.ts` in the `x-kubesec-pathname` request header
(next-intl passes the request's headers on), so no page repeats its own address. Pages keep their
titles; courses, articles, about, community and pricing add descriptions (`meta.courses`,
`meta.articles`, and the pages' existing leads). next-intl's `Link` response header is off: its
`x-default` would be the unprefixed address, while the contract says `/uz/…`.
`app/sitemap.ts` lists the public pages, the courses and the articles in every language, each with
its alternates (Next.js
[sitemap](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap)
`alternates.languages`); `app/robots.ts` points to it. Both are built per request.

— Why: one source of hreflang, the same for every page.
— Reverse: set `alternateLinks: true` and remove `alternates` from the layout.

### D-19.14 — The language switcher

DECISION (2026-12-22, step 19, W1) — `i18n/locale-switcher.tsx`, next to the notifications in the
learner header and before the account links in the public header (`languageMenu` slot of
`AppHeader` and `PublicHeader`). A menu button ("Til: Oʻzbekcha", the label visually hidden)
opens a Radix radio menu (`menuitemradio`, the current one `aria-checked`) of
"Oʻzbekcha / Русский / English", each item with its own `lang` (WCAG 3.1.2). Choosing keeps the
page and its query (`router.replace(pathname + search, { locale })`); next-intl writes
`NEXT_LOCALE`. Signed in, a Server Action first sends `PATCH /api/v1/me/settings { locale }`
and stores the profile cookie (D-19.12). The sign-in carries the page's language:
`/auth/start?locale=…` sends `ui_locales` (OpenID Connect Core 1.0 §3.1.2.1); without it, the
cookie or `Accept-Language`. Sign-out lands on the same language's home page.

— Why: the brief asks for the switcher next to the notifications, keeping the page, saved to the
profile.
— Reverse: remove the `languageMenu` props.

### D-19.15 — Browser tests in three languages

DECISION (2026-12-22, step 19, W1) — The fixture specs open web pages with their prefix
(`localized(path, locale)`, `/uz` by default); `signIn` takes a `locale`. The browser asks for
Uzbek (`use.locale: "uz-UZ"`), as a visitor without a choice would be served. The fixture API
starts a profile in its first request's `Accept-Language`, stores `locale` on PATCH and has
`/e2e/settings` to read or change it. New: `locale.spec.ts` (switcher, cookie, profile, the
order of `/`, `ui_locales`, hreflang, sitemap) and `leftovers.spec.ts` (every web route in ru and
en, `findUzbekLeftovers` outside user content). `a11y.spec.ts` runs every route of both apps in
uz, ru and en at 1440 and 390, with `<html lang>` checked; admin takes the profile (set through
the fixture) and the cookie (D-19.20).

— Why: the brief's browser checks.
— Reverse: the earlier specs used unprefixed addresses.

### D-19.20 — Admin: the profile's language, then the cookie, then the browser's

DECISION (2026-12-22, step 19, worker W5) — `apps/admin/i18n/request.ts` takes the signed-in
user's profile language (`GET /api/v1/me/settings` → `locale`), else the `NEXT_LOCALE` cookie,
else `Accept-Language` (`negotiateLocale`), else `uz` (`chooseLocale` in `i18n/config.ts`, unit
tested). The admin keeps addresses without a language (D-19.1).

- **How the profile gets there:** read on every request with the session's token, once per
  request (next-intl caches the request configuration), with a 5 s limit; any failure falls back
  on the cookie. The read sends the cookie's or the browser's language as `Accept-Language`, so a
  profile that does not exist yet starts in the language the admin sees (backend D-198). Not
  `lib/api.ts`'s client: its language comes from the page's, which this decides.
- **The cookie follows the profile:** written (one year, `LOCALE_COOKIE_MAX_AGE`) after every
  sign-in, by `onSignIn` in `auth.ts` (the callback is a Route Handler, where Next.js merges
  cookies set with `cookies()` into the answer), and by the switcher (D-19.21). The sign-in page
  after signing out then shows the profile's language.
- **Sign-in** sends `ui_locales` with the page's language (`signIn("keycloak", { redirectTo },
{ ui_locales })`); `createApi({ getLocale })` sends it as `Accept-Language`; `<html lang>` is
  the request's language. Missing ru/en keys still show the Uzbek text at run time (`merge.ts`).
- **Browser tests** pin `NEXT_LOCALE=uz` for the admin specs: Playwright's browser asks for
  English and the fixture's profiles start in Uzbek.

— Why: the contract's order. Reading the profile on each request costs one small API call per
page; a language changed on the site then shows on the next admin page, which a cookie set only at
sign-in would not do until the next sign-in.
— Reverse: drop the profile read in `request.ts`; the cookie, still written at sign-in and by the
switcher, decides alone.

### D-19.21 — Admin: the language switcher is the user menu

DECISION (2026-12-22, step 19, W5) — The sidebar's user card had a "Chiqish" button; it is now a
"•••" button (`aria-label` "Hisob menyusi") that opens the user menu, upwards: the label "Til",
the three languages as radio items, each in its own language and marked with its `lang`
(`localeNames`), then "Chiqish". Choosing a language runs the Server Action `changeLocale`:
`PATCH /api/v1/me/settings { locale }`, then the cookie. Writing a cookie in a Server Action
renders the current page again in the same answer (Next.js 16 `cookies()` docs, "Understanding
Cookie Behavior in Server Functions"), so the address, the scroll and the page's state stay
(browser test: same URL, same `window`). A failed save shows an error toast and changes nothing.

— Why: the brief puts the switcher in the admin's user menu; the 240 px card has no room for a
language control beside the sign-out button, and one menu holds both.
— Reverse: `userAction` of `AdminSidebar` takes any node; a sign-out form returns the old button.

### D-19.22 — Admin: dates, numbers and sums in the page's language

DECISION (2026-12-22, step 19, W5) — Every value goes through `formatsFor(locale)`
(`lib/format.ts`) over `@kubesec/i18n`: `date`, `dateTime`, `number`, `percent`, `money`, and
`month` ("dekabr, 2026", "декабрь 2026 г.", "December 2026", for the sign-up chart; Intl with the
package's tags and Tashkent time; the package has no month format). `@kubesec/api-client/format`
is no longer used in admin. Counts go into messages as numbers (`{n, number} ta kurs`), so a
translation can make a plural of them.

- Sums: the API sends tiyin; `formatMoney` writes whole soʻm, so a sum with tiyin is rounded
  (the old `formatSum` wrote "149 000,50 soʻm"). Prices are whole soʻm.

— Why: the brief and the contract: numbers, dates and money never written by hand.
— Reverse: none needed; `formatsFor` is the one place.

### D-19.23 — Admin: user content keeps its own language

DECISION (2026-12-22, step 19, W5) — Course, module, lesson, lab, exam, article and live-lesson
texts, names, a user's headline, city and block reason, and the YouTube channel's name carry
`lang` = the item's `locale` when the API sends one, else `uz` (`contentLang`, `<Content>`,
`asContent` in `components/content.tsx`): in tables, headings, breadcrumbs, select options and
the session list. Fields that edit content (titles, summaries, Markdown, quiz questions, the lab
YAML) carry `lang="uz"` (`SOURCE_LANG`): the admin edits the Uzbek source, and spelling and screen
readers follow it. The new lab template's starter YAML stays Uzbek: it is lab content.

- The overview's recent events are sentences the API writes ("Uzbek sentence" in the schema);
  they are marked as content until the API answers them in the request's language with a
  `locale`.

— Why: WCAG 3.1.2, and the contract's rule that the leftover check skips elements whose `lang`
differs from the page's.
— Reverse: none needed.

### D-19.24 — Admin: problem texts

DECISION (2026-12-22, step 19, W5) — `FormError` keeps its shape: a lab code's text from the
catalogue (`lib/lab-errors.ts`), else the text of the problem's kind (`validation`, `conflict` …,
by code, then by status), and under it the API's own `detail`, which now comes in the page's
language (`Accept-Language`, D-19.20). The lab validator's messages are shown as the API writes
them, in the same language.

— Why: the catalogue's sentence says what to do; the API's detail says what exactly was wrong, and
a code the catalogue does not know still gets its explanation.
— Reverse: none needed.

### D-19.25 — Admin: "Tarjimalar", counted at build time

DECISION (2026-12-22, step 19, W5) — `/translations`, read-only, after "Maqolalar" in the
sidebar (the content it counts; the admin app admits only its role, so every admin sees it, as
with content editing).

- **Interface catalogues:** `scripts/catalogue-stats.ts` reads the sources listed as data in
  `i18n/catalogue-sources.ts` (`json`: `uz/ru/en.json`; `properties`: `messages_<locale>.properties`)
  with `@kubesec/i18n/check`, and writes `i18n/generated/catalogues.json` (counts only, no time
  stamp, git-ignored). `build`, `dev` and `typecheck` run it first; `apps/admin/turbo.json` adds
  web's catalogues to the build's inputs (`$TURBO_ROOT$`). A key counts when the Uzbek source has
  it and the language has a text for it.
- **Content:** `GET /api/v1/admin/translations/summary` (the contract's "Counters"): per kind the
  total and, per language, reviewed / draft / missing. No answer (an API without the endpoint
  answers 404) shows "Kontent hisoblagichlari hozircha mavjud emas." The generated client does
  not know the path yet: `lib/translations.ts` calls it through an untyped view of `GET`, and the
  fixture (`e2e/api/admin.ts`) registers it the same way.

— Why build time: the standalone server has only the files the build traced, so reading another
app's catalogues at run time would need `outputFileTracingIncludes` for them; importing them
would put every text of three web catalogues into the admin's server bundle, and could not read
the sign-in theme's `.properties`. A generated file keeps the page to a few numbers.
— Reverse: read the JSON at run time and list the files in `outputFileTracingIncludes`.

### D-19.30 — The sign-in pages in Uzbek, Russian and English

DECISION (2026-12-22, step 19) — The sign-in theme speaks the realm's three languages (backend
D-215). Uzbek keeps its whole default set (`i18n.uz.ts`); Russian and English start from
keycloakify's own sets, and `withCustomTranslations` in `src/login/i18n.ts` adds ours per
language:

- **Our keys (`ks*`), 40 in each language.** New: `ksLanguage` (the switcher's name) and
  `ksLoginCta` / `ksRegisterCta` for the two submit buttons. The tabs and titles keep `doLogIn` /
  `doRegister`, so Russian reads «Вход» / «Регистрация» on them and «Войти» /
  «Зарегистрироваться» on the buttons, as the glossary asks.
- **The server's messages the sets lack.** keycloakify 11.16.7's Russian set has 221 of its 470
  keys: without our texts, 316 of the 525 keys of the server (26.8.2) would show in English on a
  Russian page. Russian adds 322 texts, English the 70 that are newer than keycloakify's English.
- **Corrections of keycloakify's texts**: 137 in Russian, 265 in English. They follow the
  glossary (аккаунт, not «учётная запись»; "email" in one spelling; ё; «ёлочки»; Sign in / Sign
  up; sentence case) and the Uzbek meaning: Uzbek hides a lockout behind "Email yoki parol
  notoʻgʻri.", so Russian and English do too.
- Counts: Uzbek 110 (40 + 70), Russian 499, English 375. They are machine drafts, listed by
  `pnpm i18n:review` (D-19.32).
- keycloakify types every language of `withCustomTranslations` with the same keys, which
  overrides of its sets cannot have. The build reads the argument as a literal, so a cast is not
  possible: three `@ts-expect-error` lines, one per language.
- **The switcher**: "Oʻzbekcha · Русский · English", top right of the form column, in this order
  whatever order the server lists them (it sorts by name). Each link is the server's
  `kc_locale` address and carries `lang` and `hreflang`; the current one has
  `aria-current="true"`. With one language in the realm there is no switcher. A unit test
  compares the order and the names with `@kubesec/i18n`'s `locales` and `localeNames`.
- `test/wording.test.ts` runs per language: every key of the server and of keycloakify has a text,
  our texts keep the Uzbek placeholders, no page text says "Keycloak", and the glossary checks
  above hold for every Russian and English text a page shows.

— Why: the brief asks for the three languages on the sign-in pages, with the site's switcher and
no "Keycloak". keycloakify's sets alone would leave Russian pages half English.
— Reverse: remove `ru` and `en` from `withCustomTranslations` and the realm's languages (backend
D-215). The pages then show keycloakify's sets, which the realm no longer offers.

### D-19.31 — The identity e-mails in three languages; their files leave the build escaped

DECISION (2026-12-22, step 19) — `src/email/messages/messages_{uz,ru,en}.properties` have the same
93 keys in the same order, and `theme.properties` says `locales=uz,ru,en`. D-18.2's white design
stays; `template.ftl` takes `lang` from the e-mail's `locale`, as the server's own template does.

- **Subjects**: one per kind of e-mail and per language, the designed ones under "KubeSec.uz".
  The invitation and the other action e-mails share `executeActionsSubject` ("KubeSec.uz
  hisobingiz", «Ваш аккаунт KubeSec.uz», "Your KubeSec.uz account"): the server's e-mail theme
  has one subject key per kind of e-mail and none in its templates (base
  `messages_en.properties`, 26.8.2), so a subject cannot follow the requested actions.
- **Encoding**: the sources are UTF-8. keycloakify re-writes the message files of a plain
  FreeMarker theme with `properties-parser`, which escapes every letter outside ASCII as `\uXXXX`
  (`generateResources.ts`, `i18n_for_spas_and_native`). In the JAR built on 2026-12-22 all 93
  texts of each language decoded to the source text, ʻ and Cyrillic included.
  `scripts/check-jar.sh` now checks the three files' counts and that the Uzbek and Russian
  letters came through.
- **MessageFormat**: the server formats every text with Java's `MessageFormat`, where `'` opens a
  quote. No text has a straight apostrophe (a test checks it); English writes "do not".
- **Russian units after a number**: the link lifetime reads «Ссылка действует {0}.», and the
  unit takes the accusative through `ChoiceFormat` ranges up to 99 (1 минуту, 2 минуты, 5 минут,
  21 минуту). From 101 on, some numbers get the wrong form; no link of the realm lives that
  many units.
- `test/email.test.ts` runs per language: the keys and order of the Uzbek file, its
  placeholders, a subject for every kind of e-mail, no "Keycloak", no straight apostrophe, and
  every subject translated.

— Why: the brief asks for every e-mail and subject in the three languages, and no "Keycloak".
— Reverse: `locales=uz` and delete the two files; the server then sends Russian and English with
its stock texts.

### D-19.32 — The theme's texts in the review files; a stack check of the languages

DECISION (2026-12-22, step 19) — `pnpm i18n:review` lists the sign-in pages' texts we wrote (all of
`withCustomTranslations` in Russian or English, beside the theme's Uzbek for the key), not
keycloakify's own sets, and the e-mail files as before. `apps/auth-theme/scripts/texts.ts`
reads both sources as literals without running them; the theme's tests use the same reader.

`e2e/stack/sign-in-languages.spec.ts` (against the running stack, for ru and en):

- the site's `/<lang>/login` opens the sign-in page with `ui_locales`, in that language: `lang`,
  no Uzbek left (`findUzbekLeftovers`), no "Keycloak", the switcher's three names in order;
- a learner who picks the language on the Uzbek sign-in page's switcher and signs up becomes a
  user of that language; a password reset then asked for from the Uzbek page arrives in that
  language (subject, `lang`, heading, no Uzbek, no "Keycloak").

It imports the leftover check from `packages/i18n/src/leftovers.ts` by path: the e2e package does
not depend on `@kubesec/i18n`.

— Why: the brief asks that sign-in opens in the chosen language and that e-mails arrive in it
(Mailpit); the review files must hold every text we drafted.
— Reverse: remove the source from `SOURCES` and delete the spec.

### D-19.40 — Problem texts: the catalogue first, then the API's detail

DECISION (2026-12-22, step 19, W6) — `lib/problems.ts` (`problemMessage`) picks a failed action's
text in this order:

1. one of the backend's 15 platform codes (`bad-request` … `internal`) or `unreachable` → its
   `errors.*` key (`PROBLEM_TEXTS`; `bad-request` reads as `errors.validation`, `unreachable` as
   `errors.unavailable`);
2. a lab code (`lab-*`) → its `lab.*` key, as before (`labCodeText`);
3. any other code → the problem's `detail`, which the API now writes in the page's language
   (`Accept-Language`, D-19.1);
4. no detail → the status text (`errors.<ErrorKey>`).

`FormError` and the toasts use it through `useProblemText()`. New keys: `errors.unauthorized`,
`accountBlocked`, `emailUnverified`, `gone`, `unprocessable`, `notImplemented`. Unit tests:
`test/problems.test.ts`; `test/errors.test.ts` checks that `errors` holds exactly the status
keys and the platform texts.

— Why: reviewed catalogue texts exist in every language. The detail of `bad-request` and
`internal` is technical, and the fixture API's detail is the code itself. A code the catalogue
does not know still gets the server's own words.
— Reverse: show `detail` first and fall back to the catalogue.

### D-19.41 — User content says its language

DECISION (2026-12-22, step 19, W6) — Texts that come from the API as content (course, module,
lesson, lab, task, check, quiz, exam, article, doc, thread, comment, event, class, live lesson,
certificate titles and bodies, achievement texts) carry `lang`: the item's `locale` when the API
sends one, else `uz` (`contentLang(item)` in `lib/content-lang.ts`; `ownLang` for notifications,
which get `lang` only when the API says). Rules:

- `lang` goes on the element that holds only content; a region that also holds catalogue text is
  not marked as a whole.
- Content inside a sentence uses the `<content>` tag (`t.rich(key, { content: inLang(lang) })`,
  `components/content.tsx`); the keys that gained it are listed in D-19.44.
- An accessible name that joined a catalogue word and a title (`aria-label="PDF: …"`) becomes
  visible text plus an `sr-only` part with its own `lang`, or `aria-labelledby` the title's id
  (lab cards, the active lab). An attribute cannot carry a second language, and the leftover
  check reads `aria-label`.
- What learners write about themselves (headline, city) is marked `uz`, not the profile's
  `locale`: that is their interface language, not the text's. Personal names are not marked.
- The course's `contentLang` reaches the cards of `@kubesec/ui` (D-19.42).

— Why: WCAG 3.1.2 (language of parts). Content stays Uzbek in phase 1, and a Russian page must
say which parts are Uzbek for screen readers and for the leftover check (D-19.15).
— Reverse: drop the `lang` attributes; `contentLang` and `inLang` can stay unused.

### D-19.42 — `@kubesec/ui` has no Uzbek of its own

DECISION (2026-12-22, step 19, W6) — The shared components take every text from props; their
Uzbek appears only in tests and comments, so admin needs no labels provider. Two optional props
were added: `contentLang` on the course cards (title, description, author; not the tag, which is
catalogue text) and `locale` on `CountUp` (an Intl tag; without it, the earlier Uzbek grouping).

— Why: one place for texts (the app's catalogue), and admin compiles unchanged.
— Reverse: remove the two props.

### D-19.43 — Dates and numbers through the page's formatters

DECISION (2026-12-22, step 19, W6) — `lib/format.ts`: `formatters(locale)` (async Server
Components: `getLocale().then(formatters)`) and `useFormat()` (the rest) wrap `@kubesec/i18n`
in the page's language and Tashkent time: `date`, `dateTime`, `time`, `dayMonth`, `relative`,
`number`, `percent` (70, not 0.7), `money` (the API's tiyin, whole soʻm), `hours` (seconds →
hours with one decimal, a number) and `intl` (the Intl tag, for `CountUp`). Every page and
component uses them; `@kubesec/api-client/format` remains only for `formatClock` and `isoDay`,
which have no language, and `lib/live.ts` lost its own time format.

A number that can be large or fractional reaches its message as a number with `{n, number}`
(`common.hours`, `courseDetail.includes.video`, `lesson.points`, `lesson.pointsTotal`,
`ctf.kube`): intl-messageformat writes a plain `{n}` with `String()`, without grouping and with
a dot. Small counts stay `{n}` and are passed as numbers, so the translators can use plurals.

— Why: the brief asks for every date, time, number and sum in the page's language.
— Reverse: call `@kubesec/i18n` with a fixed `uz`.

### D-19.44 — Placeholders in messages are ICU arguments

DECISION (2026-12-22, step 19, W6) — Design figures that are not known yet ("[N]") are arguments
now, given by `homeFigures` in `lib/content/home.ts`; a real number later changes that file
only. Key names stayed. Changed placeholders or tags:

- `home.demo.counter` `{current} / {total}`, `home.demo.kube.value` `{n}`,
  `home.demo.kube.rank` `#{rank}`, `home.demo.certificate.text` `{percent}%`,
  `home.proof.students` `{n}+`, `home.proof.rating` `{rating}/5`, `home.business.members` `{n}`;
- `{n, number}`: `common.hours`, `courseDetail.includes.video`, `lesson.points`,
  `lesson.pointsTotal` (also `<count>`), `ctf.kube`;
- `<content>`: `quiz.hint`, `courseDone.text`, `courseDetail.enrolledText`, `classes.card.due`,
  `classes.feed.assignmentText`, `classes.roster.removeTitle`, `articles.cardMeta`,
  `articles.featuredMeta`, `lesson.next`.

"[N]" inside a `t.raw` list (`pricing.plans.free.features`) stays literal text: `t.raw` does not
format. The CTF samples' "[KUN] [SOAT]" stay in `lib/mock` until the CTF API exists.

— Why: the brief asks for ICU instead of hand-made placeholders, and the translators need the
arguments to write their own word order.
— Reverse: put the "[N]" back into the texts.

### D-19.45 — Design boards and sample data

DECISION (2026-12-22, step 19, W6) — `/ui` (reachable in production, `noindex`) and
`/dev/states` (a production build without sample data has none) are the designers' boards in
Uzbek: their `<main>` says `lang="uz"`; their catalogue texts follow the address. The sample
data in `lib/mock` counts as Uzbek content. Sample texts on production pages became catalogue
keys, because they are the platform's words: the home page's sample teams
(`home.business.sample.*`) and terminal lines (`home.labs.terminalReady`,
`terminalKubeconfig`), the sign-in panel's terminal (`auth.terminalOpening`,
`terminalWelcome`) and the about page's team placeholders (`about.memberName`, `memberRole`).

— Why: translating the boards would cost hundreds of keys for pages no learner sees; marking
them keeps the leftover check and screen readers right.
— Confirmed by the owner (2026-12-22, step 19 follow-ups): the boards stay Uzbek only; no
translation is planned. Their headings, sample data and notes are not in the review files, and a
new board text needs no ru or en entry (the catalogue keys the boards share with the app's pages
still do).
— Reverse: catalogue the boards' samples and drop `lang="uz"`.

### D-19.50 — A language picked on the sign-in page is offered once

DECISION (2026-12-22, step 19 follow-ups) — When an existing account signs in after picking a
language on Keycloak's sign-in page that its profile does not have, the web app asks once, in the
picked language: "Use English from now on?" (ru «Перейти на русский язык?», uz "Bundan keyin
oʻzbek tilida davom etasizmi?"). Nothing changes until the user answers.

- At sign-in (`auth.ts`) the access token's `locale` claim (Keycloak's `profile` scope; the
  account's attribute, which a pick on the sign-in page sets, backend D-199 and D-215) is
  compared with the profile's language from `GET /api/v1/me/settings`. When they differ, the
  picked language goes into the `kubesec-locale-offer` cookie (httpOnly, lax, for the browser
  session). A new profile starts in the picked language (backend D-199), so it is never asked.
- `LocaleOffer` (server) in the public and learner layouts reads the cookie and renders the card
  with `getTranslations({ locale: picked })`, marked `lang`; the page keeps its own language. The
  card is a region named by its question, fixed at the bottom of the window.
- Yes: `answerLocaleOffer(true)` saves the picked language (`PATCH /api/v1/me/settings`), keeps
  it for the proxy (D-19.12) and moves the page to it, as the switcher does (D-19.14). No:
  `answerLocaleOffer(false)` saves the profile's language again; core-api then gives it back to
  Keycloak (backend D-218), so the next sign-in's token agrees and nothing is asked again. Both
  remove the cookie; so does a choice in the switcher.
- The fixture identity server keeps a `locale` per account (picked through its cookie
  `e2e_picked_locale`) and puts it in the tokens; the fixture core-api follows D-199 and D-218.
  `e2e/tests/locale.spec.ts` and the stack's `sign-in-languages.spec.ts` cover both answers.

— Why: the owner asked that a sign-in page choice never change the profile silently, and for a
one-time question instead.
— Reverse: drop `LocaleOffer`, the cookie and `answerLocaleOffer`; a sign-in page choice then
changes nothing for an existing account (as before).

## Later tasks

- **A session list for learners** ("Faol sessiyalar" in Settings) needs an API.

### D-19.51 — Google's YouTube round trip ends on the admin's live page

DECISION (2026-12-22, YouTube redirect) — Google returns to core-api's
`/api/v1/youtube/oauth/callback` on `localhost` (backend D-219: Google refuses plain http on
`*.localhost`, where the admin app's session lives), and core-api sends the browser to the admin
app's `/live?youtube=<outcome>`. The admin app's `/live/youtube/callback` page, its component and
the `completeYoutube` action are removed (D-79 in the backend is replaced).

- `parseYoutubeReturn` (`lib/live.ts`) reads `youtube` (`connected`, `denied`, `expired`,
  `unavailable`, `failed`) and, for `refused`, `reason` (`code`, `scope`, `no-refresh-token`,
  `no-channel`, `api`); a refusal with another reason is `failed`, any other value is nothing.
  Each is a message under `live.youtube` in uz, ru and en.
- The provider panel shows it in the YouTube section: `connected` as a status, the others as an
  alert. It is shown once: the page removes `youtube` and `reason` from the address
  (`history.replaceState`, other parameters stay), and connecting or disconnecting again hides it.
- Fixture: `POST /admin/live/youtube/connect` connects the channel and answers with
  `/live?youtube=connected` as the authorization address, Google and the callback in one step.

— Why: the callback cannot be in the admin app on the local stack; the outcome has to reach the
admin in their language, so core-api sends codes, not texts.
— Reverse: with an https admin origin registered at Google, the callback page and the
bearer-authenticated `POST` can come back (backend D-219's reverse).

### D-19.52 — The browser tests get 60 minutes in CI

DECISION (2026-12-23) — CI's `e2e` job has `timeout-minutes: 60` (was 30).

- The owner's log of the run after the step 19 push: 788 tests passed, then "The operation was
  canceled". The suite has 890 tests since step 19 (a11y 462, reduced 154, leftovers 94, …).
- The job runs one Playwright worker: Playwright's default is half the logical cores, and the
  standard Linux runner for private repositories has 2. The log's tests take about 1.5 to 2 s
  each, one after another, after about 6 to 8 minutes of install and build: 30 minutes end near
  test 800.
- Not measured: the run page's own reason. "has exceeded the maximum execution time" confirms
  this; "Canceling since a higher priority waiting request" would mean a newer push replaced the
  run (`cancel-in-progress`), and the limit would not be the cause.

— Why: the image job needs only `checks`, so images were published, but main stayed red. A longer
limit costs no extra minutes; shards would build web and admin once per shard, and more workers
on two cores would slow the Next servers the tests use.
— Reverse: shard the suite (`--shard`) over a matrix, or set `workers` for CI after measuring it.

### D-19.53 — The tests run on the developer's machine, CI builds the images

DECISION (2026-12-23) — GitHub Actions no longer runs the tests on a push.

- `ci.yml` keeps one job, `image` (web, admin, auth-theme): build, smoke test, a Trivy scan of the
  image's `docker save` archive that fails on CRITICAL, push to GHCR. It runs on pushes to main
  and v* tags; pull requests start nothing. A push that changes only `**.md`, `docs/**`, `e2e/**`,
  `apps/*/test/**`, `packages/*/test/**` or `tests.yml` builds no image (`paths-ignore`).
- The test jobs (checks, e2e with D-19.52's 60 minutes, auth-theme) moved unchanged to
  `tests.yml`, which runs only by hand (`workflow_dispatch`).
- Before every push: `scripts/check.sh` (Prettier, lint, typecheck, unit tests), with `--e2e`
  also the browser tests: the HLS stream when missing, web and admin built in mock mode, the
  Playwright suite on a quarter of the logical cores (`E2E_WORKERS` overrides). Measured
  2026-12-23 on the 22-core laptop: 26 of 26 Turbo tasks; with `--e2e` 890 of 890 in 7.2 min on 5
  workers. Playwright's default, half the cores (11), took 7.9 to 8.3 min and failed 1 or 2 tests
  per run: the browsers share the machine with the web, admin and mock API servers, long admin
  flows took 26 to 33 s instead of 9 to 11 s and ran past the 30 s test timeout, and the
  segmented-control check measured before React had hydrated `/ui` (that test now measures again
  until it passes, up to 15 s).
- The separate `scan` job, its SARIF artifacts and `code-scanning` are gone, so is the
  `CODE_SCANNING_ENABLED` variable; the CRITICAL gate stays, before the push.

— Why: the owner, 2026-12-23: the organisation's Actions minutes ran out; the tests should run on
the developer's machine. The images stay in Actions because the production server's Watchtower
follows the `main` images in GHCR (until backend D-280: a deploy names a commit); one job instead of three
saves the runner start, checkout and image download the scan job needed. Backend D-225 does the
same.
— Reverse: restore `.github/workflows/ci.yml` from before this commit (checks → e2e, image →
scan → code-scanning, on pull requests too) and delete `tests.yml`.

### D-19.54 — The pricing page says "coming soon" while nothing is sold

**Decision (2026-12-23).** While the deployment does not sell plans (`KUBESEC_BILLING_ENABLED` is
not `true`, which is how production runs), `/pricing` shows no plan, no price and no FAQ. It
shows the page's eyebrow, the heading "Tez kunda" ("Скоро", "Coming soon"), one sentence that says
the platform is free for now and that the plans and prices will be announced, and one button:
"Roʻyxatdan oʻtish" to `/register` for a visitor, "Kurslarga oʻtish" to `/courses` for someone
signed in. With billing on, the page is `Pricing.dc.html` as before.

- New strings, in the three languages: `pricing.soon.title`, `.lead`, `.signUp`, `.courses`,
  and `nav.pricingSoon` for the badge.
- Search engines: the notice is `noindex` (`robots` in the page's metadata; its title and
  description are the notice's), and `app/sitemap.ts` leaves `/pricing` out. Both come back with
  billing.
- The header and the footer keep their "Narxlar" link, with a small "Tez kunda" badge after it
  (`NavLink.badge` in `@kubesec/ui`, the muted `Badge`; `lib/navigation.ts` sets it). The badge is
  part of the link, so its name is "Narxlar Tez kunda".
- Before, the page without billing showed the three plan cards with Pro "by agreement"
  (backend D-118). That branch is gone from the page: with billing on, Pro always has its
  checkout link. `pricing.plans.pro.ctaContact` has no user left and stays in the catalogues.
- Checked for prices and "buy" buttons without billing: the home page, the course catalogue and
  course page, the lab cards, the settings, the payment history, the FAQ (it exists only on the
  pricing page) and e-mails (the frontend sends none; the sign-in theme's do not mention plans).
  None shows a price or a checkout link; `/checkout` is 404 and its action refuses (step 13).
  What stays: the links to `/pricing` from the home page ("Tariflar"), the settings ("Tarifni
  oʻzgartirish"), the empty payment history, a locked lab's card ("Tariflarni koʻrish") and the
  "plan required" redirect, which now lead to this notice; the plan names (the "PRO" tag, the
  catalogue's plan filter); and a subscriber's own price and payments in the settings. Whether a
  Pro course or lab is open to everyone while nothing is sold is core-api's decision, not this
  page's.
- Tests: `e2e/tests/billing-off.spec.ts` (the notice in three languages at 1440 and 390 px with
  overflow and axe, `noindex`, the badge, the sitemap), `e2e/tests/web.spec.ts` (with billing: the
  plan cards, the FAQ, no badge, no `noindex`), `e2e/stack/billing.spec.ts`.

— Why: the owner, 2026-12-23: the prices are not decided, so the page should say "tez kunda".
The switch is the billing setting because it already means "this deployment sells plans".
— Reverse: remove `PricingSoon` and its early return in `app/[locale]/(public)/pricing/page.tsx`,
the `robots` of its metadata, `pricingBadge` in `lib/navigation.ts` and the filter in
`app/sitemap.ts`, and restore the "Pro by agreement" card (`routes.about`,
`plans.pro.ctaContact`) and the tests.

### D-19.55 — One renderer for editable pages: `PageBlocks`

Step 20 makes the About page content that the admin app edits per language (backend contract
`docs/step20-contract.md`, 2.3 and 2.9). The page is a list of typed blocks; no HTML is stored.

- `PageBlocks` in `@kubesec/ui` draws the list. The public page and the admin preview use this one
  component, so the preview cannot differ from the page.
- Every text is a React text node. There is no `dangerouslySetInnerHTML` and no HTML parser. A
  link gets an `href` only when `isSafeHref` accepts it (the API's `is_safe_href`: http, https,
  mailto, `#`, a site path; no control character, no backslash); otherwise its text is shown
  without a link, and a call-to-action button with such an address is left out. The API already
  refuses these addresses; the renderer does not rely on that.
- Layout comes from the order of the blocks (`groupPageBlocks`): team members that follow each
  other form one grid, a heading right before them is the grid's title, and headings, texts and
  images that follow each other form one 820px column. Other blocks stand alone, 72px apart.
  With the blocks the API seeds from the messages (hero, cards, heading, four members) the markup
  is today's About page; `packages/ui/test/page-blocks.test.tsx` compares the two in uz, ru and
  en. The only difference is the `id` of the team title (`page-block-2`, was `team`; nothing
  linked to it).
- A cards block with its own title gets an `h2` and its cards `h3`; without one the cards are `h2`
  as before. Numbers are a `dl`. A member without a photo shows the word the page passes in
  (`labels.photo`, "Rasm").
- Images are plain `<img loading="lazy">`: the files are uploads of unknown size served by the
  API with a year of caching, and `next/image` would need the API host configured per deployment.
- The block types and `isSafeHref` are also exported without React (`@kubesec/ui/page-blocks`) for
  the admin editor's logic and its Node tests.

— Why: one renderer keeps "what the editor sees" and "what readers get" the same, and text-only
rendering makes stored content harmless whatever reaches the database.
— Reverse: delete `components/page-blocks.tsx`, `lib/page-blocks.ts`, `lib/safe-href.ts`,
`src/page-blocks.ts` and their exports.

### D-19.56 — The page editor: a list of block forms, rich text as marked plain text

- The admin editor (`apps/admin/components/content/pages`) is a list of blocks, each with the
  fields of its type and three real buttons: up, down, delete. At either end the move button is
  `aria-disabled` (not `disabled`), so it keeps the focus; after a move the focus stays on the
  pressed button of the moved block and a live region says the new place. A block with text asks
  before it is deleted; an empty one does not.
- A rich text is edited as plain text with a toolbar, like articles (`MarkdownField`,
  `lib/blocks.ts`): `**bold**`, `_italic_`, `` `code` ``, `[text](address)`, lines that start with
  `- ` or `1. ` for lists, an empty line between paragraphs, a backslash before a sign that is
  meant as text. `lib/page-blocks.ts` turns it into the API's nodes and back without loss (tested
  both ways). A WYSIWYG editor would need a new dependency and its own accessibility work; the
  preview under the form shows the result with the public renderer.
- An underscore inside a word is a letter of the word: italic text starts after, and ends before,
  something that is not a letter or a digit, so `kube_system` and `a_b_c` stay as written. The
  price: half a word in italics cannot be written. Such text (possible only through the API) keeps
  its letters and loses the italics when it goes through the form.
- The form keeps optional texts as strings and sends them only when they are not empty. A
  member's photo description is sent only with a photo.
- `checkPage` checks the contract's limits, required fields (image and photo alt text among
  them) and addresses before saving, so the form can name the field; the API checks again.
- An image is uploaded when it is chosen (PNG, JPEG, WebP, 2 MiB; checked in the browser first)
  and the block keeps its id. Its alt text is a required field of the block, per language.

— Why: the same structured approach as the article editor, with no new dependency.
— Reverse: delete `apps/admin/components/content/pages`, `apps/admin/lib/page-blocks.ts` and the
`pages` messages.

### D-19.57 — The About page comes from the pages API; where the pieces are wired

- Web `/[locale]/about` asks `GET /api/v1/pages/about` on every request (no cache in the web app;
  core-api caches, backend D-229) and draws the blocks with `PageBlocks`. Title and description
  go to the metadata. When the API has no page or does not answer, the page is drawn from the
  catalogue (`aboutBlocks` in `lib/content/about.ts` builds the same blocks core-api seeds), so
  an empty database still shows the page. The contact section stays a fixed part of the route.
- `localeFallback`: the step-19 pages have no notice, they only mark content with its language
  (D-19.41). This page does both: the blocks carry `lang="uz"`, and a short note above them says
  that the page is not translated yet (`about.fallback`, new in the three catalogues). A whole
  page in another language without a word about it would look like a fault.
- Images: core-api answers a path on its own origin (`/api/v1/media/{id}`), and the browser only
  reaches the apps. Both apps therefore pass the bytes on at `/api/media/[id]` (outside the
  session proxy, public like the API route; one year of caching, `nosniff`, only PNG, JPEG and
  WebP types are passed). `PageBlocks` takes the app's address (`mediaUrl` prop) before the
  block's own.
- Admin: `/content/pages` lists the pages with a state per language (`missing` is shown), and
  `/content/pages/[slug]/[locale]` is the editor: title and description, the block list, the
  preview, and the history with View (`?revision=<id>`, drawn with `PageBlocks`) and Restore.
  "Sahifalar" is a sidebar item after "Maqolalar"; `activeSection` now takes the longest matching
  section, because `/content/pages` lies inside `/content`.
- Saving, publishing, discarding, restoring and uploading are Server Actions
  (`lib/actions/pages.ts`). Publish asks first, and saves the form as the draft before it
  publishes when the form has changes, so what is published is what is on the screen. Restore
  copies a revision into the draft and resets the form; it publishes nothing.
- The upload goes through a Server Action as a form, so `serverActions.bodySizeLimit` is 3 MB in
  the admin app (the API takes 2 MiB; the default is 1 MB).
- What the API refuses comes with JSON pointers (`/blocks/2/href`); `issuesFromPointers` shows
  each at its block and field, next to the form's own findings. `no-draft`, `storage-off`, 413
  and 415 have texts of their own (`errors.codes`).
- In the preview and in a viewed revision the hero's title is an `h2` (`heroLevel`): the admin
  page has its own `h1`.
- Fixture API (`e2e/api/pages.ts`): every route of the contract, a copy of the page per signed-in
  person, uploads kept for everyone. `server.ts` now passes a request body with an image type on
  as bytes and can answer bytes (`Binary`).

— Why: the owner wants the About text edited without a deployment, per language, with drafts and
a history (step 20).
— Reverse: restore `app/[locale]/(public)/about/page.tsx` from before this step, delete both
`app/api/media` routes, `apps/admin/app/(panel)/content/pages`, `lib/actions/pages.ts`, the
sidebar item and the `pages` messages, and the fixture file with its project in
`e2e/playwright.config.ts`.

### D-19.58 — CTF events on the web: real events, pages that follow the event's stream

- `/[locale]/ctf/competitions` lists the events of `GET /api/v1/ctf/events`; the sample
  competition (`lib/mock/ctf.ts`, `lib/mock/play.ts`) is deleted. The CTF hero and the "CTF arena"
  card of `/play` point at the event that runs now, else at the next scheduled one
  (`nextEvent`), and are left out when there is none. "MENING BAYROQLARIM" has no API and stays
  "not available".
- `/[locale]/ctf/[event]` is the event (the slug `competitions` is the list and is reserved by
  the API): state, times in Tashkent time, join (with the invite code of an `invite` event),
  the team panel of a team event, the challenges by category once the event has started and the
  caller has joined, and the scoreboard. `/[locale]/ctf/[event]/challenges/[id]` is one
  challenge; anyone who has not joined, or comes before the start, is sent to the event page.
- Texts written by administrators (descriptions) are `RichNode` lists drawn by `PageBlocks` as
  React text nodes; nothing is rendered as HTML.
- Live updates: `<CtfLive>` opens an `EventSource` on the app's own
  `/ctf/events/[slug]/stream`, a route handler that passes core-api's stream on with the session
  token (as `/labs/sessions/[id]/events`). A nudge carries no data: the page reads again with
  `router.refresh()`, 150 ms after the last nudge, so the board, the state and the challenges'
  values change without a reload and what is typed stays. The first message of the first
  connection is skipped (the page was just rendered); after a reconnect it counts.
- A frozen board is the API's (`frozen`, `frozenAt`): the page shows it with a notice and does
  not work anything out itself.
- An instance challenge starts an ordinary lab session and opens it on the existing lab screen
  (`/play/sessions/[id]?event=…&challenge=…`), whose breadcrumb and exits lead back to the
  challenge.

— Why: step 20 replaces the designed sample with the real competition; the token must not reach
the browser, so the stream goes through the app.
— Reverse: restore `lib/mock/ctf.ts`, `lib/mock/play.ts`, `components/ctf/ctf-board.tsx` and
`components/play/play-hero.tsx` from before this step; delete `app/[locale]/(app)/ctf/[event]`,
`app/ctf`, the new files of `components/ctf`, `lib/ctf.ts`, `lib/actions/ctf.ts` and the
`ctfEvent` messages.

### D-19.59 — The flag form keeps nothing and says nothing about a wrong flag

- The field is not React state: it is read once when the form is sent and emptied before the
  request leaves. The Server Action (`submitFlag`) returns one of `correct` (points, first
  solve), `wrong`, `rateLimited` (seconds) or `failed`; no answer carries any part of what was
  typed, nothing is logged, and nothing is put in the address or in storage.
- A wrong flag is one sentence ("Bayroq notoʻgʻri."), the same for every wrong value: no
  "close", no length or format remark. The field's hint is general.
- 429: "too many tries, try again in N seconds", with N from `Retry-After` (60 without one),
  counted down; the button is disabled until then. The limit itself is the API's.
- Hints are taken explicitly, a free one too (backend D-235); a paid one asks once more with its
  cost before it is charged.
- Other refusals (`ctf-not-running`, `ctf-team-required`, `ctf-disqualified`, …) show the API's
  own text in the caller's language (D-19.40).

— Why: contract 3.11: a neutral answer, a clear rate-limit message, and a flag that never
stays in the client.
— Reverse: none wanted; the form is `components/ctf/flag-form.tsx`.

### D-19.60 — Admin: "CTF" with challenges and events, each part saved by itself

- A sidebar item "CTF" (`/ctf`, after "Imtihonlar") with two tabs: `/ctf/events` and
  `/ctf/challenges`. Not designed: built from the panel parts of the other sections.
- A challenge (`/ctf/challenges/[id]`) is panels that save separately (Server Actions in
  `lib/actions/ctf.ts`), so a refused flag does not hold back a text: texts (tabs uz/ru/en, a
  "missing" mark on a language without a title; the description uses the pages editor's rich
  text field), settings and scoring (a dynamic challenge shows three points of its curve), flag,
  hints (texts per language, cost, wait), files, status, YAML export, and the learner's view
  (`?preview=uz|ru|en`, drawn with `PageBlocks` from the API's preview).
- The flag is write-only. The field is empty on every render and is emptied after saving; the
  page shows only "flag set / not set" and how it is checked. Changing the rules asks for the
  value again, as the API does.
- YAML: `/ctf/challenges/import` validates (errors with line and column) and imports; the export
  is shown, copied or downloaded and has the flag's hash only.
- An event (`/ctf/events/[id]`): titles in three languages, times entered and shown in Tashkent
  time (stored in UTC), access, solo or teams, freeze, the challenge picker with an order, and
  publish/unpublish. The invite code is shown once, right after it is made; later only "code
  set". The class of a `class` event is entered as its id: there is no class list for
  administrators in the API yet.

— Why: contract 3.11 (3); the write-only flag and the code shown once follow the API, which
keeps only keyed hashes.
— Reverse: delete `app/(panel)/ctf`, `components/ctf`, `lib/ctf.ts`, `lib/ctf-data.ts`,
`lib/actions/ctf.ts`, the sidebar item and the `ctf` messages.

### D-19.61 — Challenge files: uploaded through a route handler, downloaded through one

- Admin: `POST /api/ctf/challenges/[id]/attachments?name=` (a route handler, not a Server
  Action: `serverActions.bodySizeLimit` stays 3 MB, D-19.57). It takes only a same-origin request
  (the `Origin` host must be the app's), only a signed-in administrator, a file name without
  path parts and a declared length of at most 20 MiB (413 before a byte is read, 411 without a
  length); it then streams the body to core-api with the session token and gives up after 20 s
  (504). The form refuses an empty or too large file before it is sent and has texts of its own
  for 413, 504, a second file of the same name and a full list.
- Web: `GET /ctf/events/[slug]/challenges/[id]/attachments/[attId]` passes the bytes on with the
  token, always as `application/octet-stream` with `content-disposition: attachment`, `nosniff`
  and `no-store`, whatever the file is; without a session it is 401.

— Why: a file is up to 20 MiB, and a learner's browser must never open an uploaded file as a
page of this site.
— Reverse: delete both route handlers and `components/ctf/challenge-files.tsx`.

### D-19.62 — The event monitor reads again every five seconds

- `/ctf/events/[id]/monitor`: participants, instances started, incidents; per challenge its
  solves, wrong flags and wrong-flag rate with hide/show; recent submissions; the incidents
  (another participant's flag, a burst of wrong flags); the controls (extend, write-ups, reveal
  the final board, add a hint to a challenge of this event); the full board, never frozen, with
  disqualify (a reason is asked) and reinstate; and the submission log in pages.
- The page refreshes itself every 5 s while its tab is visible (`MonitorRefresh`); it does not
  use the learners' stream, which says nothing about wrong flags or incidents.
- The log has who, which challenge, when, the result and the length of what was typed. The API
  sends neither the flag nor its hash, and the page has no place for one.

— Why: contract 3.11 (3), monitor view; polling is enough for the few administrators who watch
an event.
— Reverse: delete `app/(panel)/ctf/events/[id]/monitor` and `components/ctf/monitor-refresh.tsx`.

### D-19.63 — CTF in the browser tests

- Fixture API `e2e/api/ctf.ts`: every learner and administrator route of the contract and the
  event stream, a copy of everything per signed-in person (an administrator signed in to both
  apps meets in the web app what they made in the admin app). Seeded: four challenges (static,
  dynamic scoring with hints and a file, instance, a draft without a flag) and five events
  (running, frozen, teams, scheduled with an invite code, finished). The sample texts are
  placeholders (`[MATN]`, `[ISM]`). `POST /e2e/ctf?user=` lets a test play a rival's solve and
  the freeze, and gives the caller's dynamic flag.
- `server.ts` passes an `application/octet-stream` body on as bytes, can answer a download and a
  problem with headers (`Retry-After`).
- Projects `ctf` (web) and `ctf-admin` (admin); the new pages are in `e2e/routes.json`, so axe,
  the 390 px overflow check and the leftovers check cover them in uz, ru and en.

— Why: the suites run without core-api.
— Reverse: delete `e2e/api/ctf.ts`, both spec files, their projects and the routes.

### D-19.64 — The block editor is a package, `@kubesec/content-editor`

- The step 20 block editor moved from `apps/admin` to `packages/content-editor`, so the web
  app's teacher area can use it. It imports `@kubesec/ui` and `@kubesec/api-client` only: every
  text comes in one `messages` object (`EditorMessages`; admin passes its `pages` namespace),
  and uploading, the address of an image and the lists of the pickers come as `tools`. The
  parts it needed from admin (confirm dialog, repeater, text field) have small copies inside.
- `@kubesec/content-editor/blocks` is the part without React: the form's shape, `toEditor` /
  `fromEditor`, the form's own check and the mapping of the API's JSON pointers to fields.
  Server code (actions, the CTF forms) imports that entry.
- The About editor uses the package with `PAGE_TYPES`; nothing changed for its user.

### D-19.65 — The reading blocks in the editor, and where a refusal is shown

- The editor has every block of contract section 1. Code and cells of a table are kept as typed
  (tabs and line breaks too). A terminal takes a pasted session: lines after the prompt and a
  space are commands, the rest is output. Tabs hold 2 to 8 block lists, and a tab's type list
  has no "tabs". A heading shows its anchor; an empty one is made by the server on saving and
  then put into the form (`adoptAnchors`), so it stays as it was published.
- Pickers are native selects with a search field above them when there are more than eight
  options. A visual lesson is named by its id (there is no list API for the admin yet):
  `VisualPicker` is the one small component to swap for a real picker. What is not an id never
  leaves the form; whether the id exists is the server's answer, shown at the field.
- A 422 with JSON pointers marks the field, also inside a tab
  (`/blocks/9/tabs/1/blocks/0/text`), and the bar names the blocks by number. A pointer the
  form has no field for marks the block ("The server didn’t accept this block").
- The preview is the reader's renderer (`ReadingBlocks`, D-19.69) with its labels in the
  language of the text; admin keeps those 16 words per content language in
  `pages.preview.reading`. Cards are drawn without buttons: where they lead is the web app's.

### D-19.66 — The lesson editor: one language at a time, three forms that save separately

- `/courses/{id}/lessons/{lesson}?lang=` edits the text of one language; the tabs show each
  language's state, and a language readers do not get yet says that they get Uzbek. There is no
  design board for the tabs, the blocks, the history or import and export: the frame of
  AdminLessonEditor (main column, 320 px side column, bottom bar) is kept.
- Three things are saved separately, each with its own button: the text of the language (the
  working copy), the metadata all languages share (`PATCH …/meta`, with module and place through
  the course outline), and the kind's own form (video, lab, quiz; step 9's `PATCH
/admin/lessons/{id}`, which acts at once). The step 9 title and Markdown fields are gone from
  that form: the title is per language now and the text is the blocks. For a video, a lab or a
  quiz the blocks may be empty.
- Saving sends `baseUpdatedAt`. On 409 `stale-draft` nothing typed is lost: the bar says who
  saved and when (read again from the API) and offers to load that copy (after a question) or
  to save this one over it. Submit and Publish save the form first when it has changes.
- Publish asks first. Restore copies a revision into the draft and never publishes. A submitted
  text is not edited by import, restore or discard; it is returned with a note or published.
- Export is a download through a route handler (`/api/content/{kind}/{id}/{locale}/export`),
  because the browser has no token for core-api. Import takes pasted text or a file (up to
  1 MB) and shows the parser's lines as the API words them ("Line 7: …").

### D-19.67 — Docs: a tree with buttons, the same editor, an address per language

- `/content/docs` is the tree: up, down, "move to section" and delete are buttons (no dragging),
  each named after its node, with the result announced. Delete is offered only where the API
  allows it (nothing under the node, nothing of it ever published); the tree is at most four
  levels deep and the "move to" list leaves out what would go deeper.
- A section's names and slugs are saved per language; Uzbek comes first, and a language
  without a name uses the Uzbek one. A new page opens in the editor at once.
- `/content/docs/{id}?lang=` is the lesson editor without the lesson's parts: a slug and a
  navigation label per language, and the address the slug makes shown under it
  (`/{lang}/docs/{sections}/{slug}`). The quiz block is not offered: a quiz belongs to a course.

### D-19.68 — Review queue, course teachers, the tests

- `/content/review` lists submitted texts of lessons and docs, oldest first. A row opens the
  editor with `?review=1`: what is published and what was sent, each drawn by the reader's
  renderer, side by side (no diff).
- The course page has a "Teachers" panel: holders of the teacher role are searched a page at a
  time (`GET /admin/teachers`) and ticked; Save sends the whole list.
- Sidebar: "Darsliklar" and "Koʻrib chiqish" after "Sahifalar".
- Fixture API: `e2e/api/content.ts` (per signed-in administrator; placeholder texts only) and
  `/e2e/content`, which saves a working copy as another person would. Browser tests:
  `content-lessons.spec.ts` (every block in uz, ru and en; stale draft, review, return,
  publish, restore; import and export; metadata; teachers) and `content-docs.spec.ts` (tree,
  page with a slug per language, review queue), each its own Playwright project. `admin.spec.ts`
  follows the new lesson form. `expectAccessible` waits for the document's title: after a
  server action React swaps the `<title>` and axe sometimes ran between the two.

### D-19.69 — One renderer for the texts of lessons and docs

- `@kubesec/ui` draws the reading blocks of step 21 (`ReadingBlocks` in
  `components/page-blocks.tsx`, types and helpers in `lib/page-blocks.ts`): headings with their
  anchors and a "#" link beside them, rich text, code, terminal, callouts, image, table, tabs,
  and cards for a quiz, a lab, a visual lesson and a video. `PageBlocks` (About) keeps its own
  set and draws a reading block only when it is given the reading labels. Every text is a text
  node; a link gets an `href` only when `isSafeHref` accepts it, a card's address too.
- Code has no colouring: the repo has no highlighter and none was added. The bar above it shows
  the file name and the language, and a copy button whose confirmation is laid over its label,
  so nothing changes size. A long line scrolls inside the box.
- Terminal: the prompt is drawn but cannot be selected, and the copy button takes the commands
  without the output. The output itself stays selectable.
- Callouts say their kind in words (note, warning, security), not by colour alone.
- Tabs are our own small component (`BlockTabs`), the ARIA tabs pattern: arrows, Home and End
  move and open, one tab is in the Tab order, then the open panel. All panels stay in the
  document, so paper shows every one under its label.
- Image: the API does not send an upload's width and height, so in a text an image gets a 16:9
  box before it loads and is fitted into it whole. Without the box the text under a late image
  jumped (a browser test missed its click because of it). With sizes from the API the box could
  have the image's own shape.
- Visual lesson: `VisualLessonSlot` is a card with the lesson's title and a link, until the
  visual renderer is passed to `ReadingBlocks` as `renderVisual`. The link goes to
  `/visual/{slug}` (`routes.visualLesson`), a page this branch does not have: the visual part
  of the step makes it, or changes that one function.
- Video: framed (16:9 box) when the address is one whose player the app knows (`recordingEmbed`,
  YouTube); otherwise a card that links to the live lesson of the recording or to the address.
- The About editor in admin got only the typing it needs to keep to its own block set
  (`EditablePageBlockType`).

— Why: brief point 2; one renderer for the lesson page, the docs page and the editors' previews.
— Reverse: delete `ReadingBlocks`, `page-blocks-client.tsx` and the reading types.

### D-19.70 — A text lesson in the reading layout

- `/learn/[course]/[lesson]` for a text lesson (`components/learn/lesson-text.tsx`): the course
  sidebar of the Lesson board, a reading column, and "on this page" to its right (under the
  column below 1280px). Around the text: level and "last checked", the fallback notice, the
  summary, goals, prerequisites (lessons with a done mark and the word for it, then the
  prerequisites in words), related labs, sources, tool versions; then "done", the neighbours
  and the comments. A video or quiz lesson keeps its layout and shows its optional text under
  the player or the questions.
- The column is 544px for Uzbek and English text and 608px for Russian (`readingMeasure`), not
  the Docs board's 760px: the brief asks for 65 to 75 characters a line, 760px gives about 95,
  and Cyrillic letters are wider, so one width cannot serve both. It goes by the language of
  the text, not of the page. Code and tables use the same column and scroll inside their boxes.
- The text comes from `content` (the new blocks); a lesson that has only the step 19 `blocks`
  is still drawn from them.
- Outline: the h2 and h3 of the text; the one the reader is at is marked (`aria-current`), the
  first one before any is reached, as the Docs board draws it. Headings inside tabs are not
  listed.
- Resume: the heading the reader is at is saved 1.5 s after they reach it (`PUT progress` with
  `anchor`, status `started`; a completed lesson stays completed). On open the page jumps to
  the saved heading at once, without animation and without moving the focus, and a line fixed
  to the bottom of the window says so and offers the start. An address with its own `#anchor`
  wins. The line comes in the server's HTML, so it moves nothing.
- Time left: `remainingSeconds` as minutes (hours and minutes from 60) under the course
  progress in the sidebar, on every lesson kind.
- A lab card and a related lab lead to the lab catalogue (`/play`): a lab has no page of its
  own. Lab titles are Uzbek (backend D-249) and say so with `lang`.

— Why: brief point 3.
— Reverse: restore the lesson page's text branch from step 20 and delete `lesson-text.tsx`,
`lesson-resume.tsx`, `components/reading`.

### D-19.71 — Docs on the tree API, with an address per language

- `/docs/<path…>` reads `GET /docs/page?path=`; the path is checked first (1 to 4 slugs). When
  the API answers `redirectTo` (an old address, or another language's), the page answers 308 to
  the current address in the page's language. A published path is never given to another page
  (backend D-243), so the redirect may be permanent.
- The language switcher goes straight to the page's address in the chosen language: the page
  hands its `alternates` to the switcher (`i18n/page-alternates.tsx`). The same addresses are
  the page's hreflang links, and the sitemap lists every docs page at its address in each
  language (it reads the tree once per language and joins by the page's id).
- The tree is native disclosures (`details`): first-level sections start open as on the board,
  a deeper one only when the open page is inside it. The filter-as-you-type field of step 19
  is gone; the field now submits to the search page.
- The tree's titles, the breadcrumb's sections and the neighbours carry no `lang`: the API
  sends them translated or in Uzbek without saying which (`DocTreeNode` and `DocNeighbour`
  have no `locale`). They are marked `data-i18n-skip`.
- Three screens have no board and follow the Docs board's parts: the docs home (`/docs`:
  search, then a card per first-level section with its tree), the search results
  (`/docs/search?q=`: section, title, excerpt; states for no query, a query under 2
  characters, nothing found, a failing search and the API's rate limit; `noindex`), and the
  edit history (a disclosure under "last updated" on the page itself: revision numbers and
  dates). `/docs/search` shadows a page whose whole path would be `search`.
- Comments use `doc:{commentKey}`, so they stay with the page when it moves and in every
  language.

— Why: brief point 4.
— Reverse: restore `app/[locale]/(public)/docs` and `components/docs` from step 20.

### D-19.72 — Paper, reduced motion, nothing moves on load

- Print (`app/globals.css`): on a page with `data-reading-page` the colour tokens are swapped
  for black on white, and headers, footers, navigation, the lesson sidebar, the outline, the
  neighbours, the comments, the copy buttons and anything marked `data-print="hide"` are left
  out. Code wraps, tables and tabs show whole, and a link shows its address after its text
  (not an anchor inside the page). There is still no light theme on screen.
- Nothing new is animated: the resume jump and the outline are immediate. The tree's chevron
  turns only under `motion-safe`.
- Space is kept before scripts run: the outline's column, the 16:9 boxes of images and video
  frames, the fixed resume line. The browser tests read the Layout Instability API on the
  lesson and on two docs pages at 1440 and 390 px and allow 0.02.

— Why: brief point 5.
— Reverse: delete the print block of `globals.css` and the `data-print` attributes.

### D-19.73 — Fixtures and browser tests of the reading pages

- Fixture API: `e2e/api/docs.ts` (tree of four levels, a page translated into ru and en with
  its own addresses, an old address, revisions, search with two sentinel queries that fail)
  and `e2e/api/reading.ts` (one sample text with every block; its words are placeholders).
  The course's text lesson answers that sample with goals, prerequisites, a source, a lab and
  the saved anchor. The old `GET /docs/{group}/{slug}` handler is gone: nothing calls it.
- Projects `reading` and `docs`, each anchored at its file name; the new pages are in
  `e2e/routes.json`, so axe, the 390 px overflow check and the leftovers check cover them in
  uz, ru and en.
- The column's characters per line are measured with sentences of the site itself, in the
  language of the text, because the fixture's texts are placeholders.

— Why: the suites run without core-api.
— Reverse: delete both spec files, their projects, the two fixture files and the routes.

### D-19.74 — One renderer for visual lessons: `packages/visual-lesson`

- A package of its own, with no import from an app: `VisualScene` draws a step of a resolved
  lesson (`PublicVisualLesson`) as one SVG from the grid data. A cell `(x, y)` is projected
  with the board's 36 px tile (`x` along (31.2, 18), `y` along (−31.2, 18)); groups are
  platforms, a policy wall is a prism around its group, every node kind has a body (block,
  drum, plate or badge) and a 24 px pictogram, and a link is an arc with an arrow.
- A state is never colour alone: an allowed link is solid with a check, a blocked one dashed
  with a cross, a risky one dotted with an exclamation mark; a dimmed node is faint, a
  highlighted one has a ring. The legend says the same in words.
- The picture is `role="img"`, named by the lesson's title and described by the step's
  `description`. Output is deterministic (coordinates rounded to 0.1, no ids from time or
  order of rendering beyond React's `useId`), so each step of the NetworkPolicy lesson has a
  snapshot file. State changes fade (opacity, stroke, fill); `motion-reduce` turns the
  transition off.
- CSS variables do not work in SVG presentation attributes, so colours are token classes
  (`fill-*`, `stroke-*`); both apps list the package in `transpilePackages` and as a Tailwind
  `@source`.
- The package keeps a copy of the backend's `visual-lesson.schema.json` and of its
  NetworkPolicy lesson for its tests, and `document.ts` repeats the rules a schema cannot say
  (`checkRules`), the missing-texts pointers and the resolution of a document into one
  language. The server stays the judge; the copies serve tests, the fixture API and the
  editor's preview.

— Why: the lesson page, the standalone page, the embed in a text and the editor's preview must
draw the same picture.
— Reverse: delete the package and its two `transpilePackages`/`@source` lines.

### D-19.75 — The player: steps, keys, pills, completion once

- `VisualPlayer` (same package, a client component) shows the picture, the step's panel (step
  n of N, title, text, points, code with a copy button), the goals with their progress, the
  step buttons and Previous/Next. All words come in through `labels`, so the package has no
  message catalogue.
- Left and Right change the step while the focus is inside the player, Home and End go to the
  first and last step. A key pressed in a field, a select, an editable box or the code box
  (which scrolls with the arrows) is left alone, and so is any key with a modifier.
- Under 42 rem of its own width (a container query, so it also holds inside a text column)
  the step buttons show numbers only and the current step's name is written under them: at
  390 px nothing overlaps. The names stay in the buttons' accessible names.
- A visually hidden live region says "Step n of N. Title. Description." on every change.
- The last step shows the lab card when the lesson has a `labTemplate`, and calls
  `onComplete` once per mount, the first time it is reached; a failure shows "try again".
  A lesson that already counts (`completed`) reports nothing.

— Why: brief point 2.
— Reverse: none needed apart from D-19.74.

### D-19.76 — Where the web app shows a visual lesson

- `/[locale]/learn/[course]/[lesson]`: a lesson of `kind: visual` renders `LessonVisual`
  inside the reading shell of D-19.70 (course navigation stays). It loads
  `…/lessons/{lesson}/visual`, and the last step reports the lesson complete through the
  existing `completeLesson` action; the page's own "complete" button is not shown for it.
- `/[locale]/visual/[slug]`: the public page (`GET /visual-lessons/{slug}`), 404 for anything
  the API does not give to everybody. It has no board: title, summary, the player, then
  sources, the day of the last check and the tool versions.
- `VisualEmbed` is plugged into `ReadingBlocks` through `renderVisual` in
  `components/reading/reading-content.tsx`: inside a lesson it loads through the learner route
  `…/lessons/{lesson}/visuals/{slug}`, elsewhere through the public one. A picture that cannot
  be loaded is a note, not an error page. An embedded player reports no completion.
- A lesson the reader's language lacks comes whole in Uzbek from the API; the page says so
  and marks the texts with `lang`.

— Why: brief point 3 and the lead's note on the reading shell.
— Reverse: remove the `kind === "visual"` branch of the lesson page, the `renderVisual` prop
in `reading-content.tsx`, the `visual/[slug]` route and `components/visual/`.

### D-19.77 — The admin editor of visual lessons (no board)

- `/content/visual` lists the visual lessons with a mark per language (complete or not), the
  state of the working copy and the published version; what waits for review
  (`/admin/visual-lessons/review`) is listed above; below are "new by slug" and "import from a
  file". `/content/visual/[id]` is the editor. Neither screen has a board; they follow the
  page editor of step 20.
- The canvas is a flat grid seen from above, not the isometric picture: a cell of the canvas
  is a cell of the document, which makes dragging and arrow keys exact. The isometric result
  is the live preview under it, drawn by the real player. The canvas scrolls inside its own
  box, so 390 px never overflows.
- Everything in the canvas is a button, and a press means one of three things (a radio
  group): arrange (drag, or arrows on the focused node; arrows and Shift + arrows on a group;
  Delete), draw a link (first node, then second: the same with mouse and Enter), or set the
  chosen step's states (a press cycles a node's or link's state, or a group's wall). Every one
  of these also exists as fields and lists under the canvas, and a visually hidden status
  line says what happened.
- The document of all three languages is one state; `lib/visual.ts` holds every change as a
  pure function. History is a list of documents (100 back), letters typed into one field
  within a second are one step; Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y work anywhere in the editor,
  also in fields, because the history covers their text too.
- Language tabs count the texts a language lacks: from the saved revision's
  `languages.*.missing` while the form is unchanged, from the same rule computed in the
  browser once it is edited. The fields at those pointers say "not translated".
- Save sends `baseUpdatedAt`. On `stale-draft` the editor keeps the form and asks: load the
  other copy, or save this one over it (it then reads the new `updatedAt` first). A refused
  document is sent to `…/validate` for the texts of its problems, which are shown at their
  fields by JSON pointer and as a list whose lines open the step or element and focus the
  field. Submit and publish save first when the form has changes; publish, discard and
  restore ask; return asks for the note.
- Rich text: ONE component, `components/visual/visual-rich-text-field.tsx`, takes and gives
  the document's nodes. Inside it is the rich-text field of `packages/content-editor`, the
  one pages, lessons and docs pages are written with.
- The preview shows a text the tab's language lacks in Uzbek and marks it `lang="uz"`
  (WCAG 3.1.2): the player and the scene take `langOf`, which the preview answers for the
  Uzbek texts it fell back to.
- Elsewhere in the admin app: the `visual` block of the text editors chooses from
  `GET /admin/visual-lessons` (title, slug and state; `lib/visual-references.ts` passes the
  list in through the editor's `references`, so `packages/content-editor` stays app-free and
  falls back to a typed id without the list), and `/content/review` lists the visual lessons
  that wait under the texts, each a link to this editor.
- Export shows the saved file (YAML or JSON) with a download link; import is on the list
  page and always leaves a draft.

— Why: brief point 4; without a board the nearest existing screen is the model.
— Reverse: delete `app/(panel)/content/visual`, `components/visual`, `lib/visual.ts`,
`lib/actions/visual.ts`, the `visuals` messages, the routes and the sidebar item.

### D-19.78 — Fixtures, tests and the three drafts

- `e2e/api/visual.ts` answers the admin and reader routes of visual lessons with a state per
  signed-in person, checks a saved document with the package's rules, and owns a small course
  (`tarmoq-xavfsizligi`) with two visual lessons. So that it need not edit the learner
  fixture, a route of the fixture router may now carry a guard (`when(params)`), and the
  visual routes are registered first. `POST /e2e/visual` saves a working copy "as somebody
  else" for the stale-draft test; `GET` says how often completion was reported.
- Projects `visual` (web) and `visual-admin` (admin), anchored at their file names; the new
  pages are in `e2e/routes.json`.
- `content-drafts/visual/` holds three lessons as YAML, drafts only, never imported or
  published by this step: `rbac-who-can-do-what`, `service-to-pod-traffic`,
  `pod-security-admission`. Each statement was checked against the kubernetes.io pages listed
  in its `sources`; `lastChecked` is 2026-12-24. The unit tests validate them and the
  NetworkPolicy lesson against the schema copy and the rules, and check the Uzbek
  typography.
- The `reduced` project compared two screenshots before everything the page reads had
  arrived: the line of a CTF event's stream (`data-live="connecting"`) and the teacher list
  of a course (now `aria-busy` while it loads) came in between, under load only. Its "page is
  loaded" wait now includes both, as it already did for the chat of a live lesson.
- The API client is generated from the backend's OpenAPI of 925953f (visual lessons and the
  teacher pages); the regeneration made `LessonKind` wider, which needed one line each in a few admin and ui
  files (`visual` in the kind tones, labels and the accordion glyph).

— Why: the suites run without core-api, and content waits for review before it is published.
— Reverse: delete the fixture file, its lines in `server.ts`, the two projects and specs; the
drafts are plain files.

### D-19.79 — The teacher's area: `/teach`, for the `teacher` role only

- Three pages under one frame (`components/teach/teach-shell.tsx`): the home, the lesson texts
  and the public page, with a segmented navigation between them. No board draws them: the
  frame is the learner's dashboard's, the boxes are the class pages' cards and tables.
- The pages ask for the `teacher` role themselves (`teacherSession()`); anyone else who is
  signed in gets the app's not-allowed view and no API call is made. The API decides again:
  every `/teach` route answers 403 without the role, administrators included (backend D-255).
- The way in is a button on `/classes` ("Oʻqituvchi kabineti"), shown to teachers only, next
  to "create a class". The header's navigation is the same for every role and stays so.
- The home is one answer (`GET /teach/home`): my classes (students, average, next live
  lesson), today's and the coming live lessons with a link to the studio, the overdue
  assignments, the students who stopped, my drafts with their state and the reviewer's note.
  `toGrade` is titled "Muddati oʻtgan topshiriqlar" and says that nothing is graded by hand
  (backend D-257). The days of "stopped" are a choice of 3, 7, 14 or 30 in the address
  (`?days=`); anything else is 7.

— Why: brief points 2 and 6.
— Reverse: delete `app/[locale]/(app)/teach`, `components/teach`, the `teach` messages and
the button on `/classes`.

### D-19.80 — The class page for teachers: progress, lab and quiz assignments, announcements

- Progress by lesson (`components/classes/class-progress.tsx`, `GET /classes/{id}/progress`):
  a table per course of the assignments and one of the assigned labs, with how many finished
  and how many only started. With assignments from more than one course a selector narrows
  the view (`?course=`, a plain GET form, so it works without scripts).
- One student's progress is a page, not a drawer:
  `/classes/[id]/students/[userId]`, linked from the roster, the gradebook, and the home's
  lists. A page has an address the teacher can keep, and a drawer over a wide table does not
  fit 390 px. Somebody who is not a student of the class is the API's 404.
- "Assign" takes four targets: a lesson, a course, a quiz lesson (the lessons of the chosen
  course that are quizzes) and a lab of the catalogue (`GET /labs/catalogue`), each with a
  deadline in Tashkent time and "late allowed" (backend D-256). The gradebook and its CSV
  are unchanged.
- The teacher's page lists the class's announcements; the author changes or deletes their
  own (backend D-258), a colleague's is only shown, and a changed one says when.

— Why: brief point 3.
— Reverse: remove the two components, the student page and the two kinds from
`assignment-form.tsx`.

### D-19.81 — The teacher's lesson editor: the package's editor in a web frame

- `/teach/content` lists my drafts and, per course I teach, every lesson with the state of
  its three languages; `/teach/content/lessons/[id]?lang=` edits one language;
  `/teach/content/lessons/new?course=` adds a text lesson (or a visual one, when the teacher
  has a visual lesson) to a module.
- The blocks, the preview and the checks are `@kubesec/content-editor`, the same code as the
  admin panel's. The frame around them (`components/teach/lesson-editor.tsx`) is the web
  app's own: the admin's frame is not in the package, uses the admin's actions and messages,
  and has "Publish". The editor's words come from the web messages (`contentBlocks`, a copy
  of the admin's `pages` block texts, and `teach.editor`).
- The bar has preview, save draft, "Koʻrib chiqishga yuborish" and delete draft; no publish,
  no Markdown import or export. Sending saves the form first when it differs.
- A sent text is drawn read-only with the reader's renderer and its state; the API would
  refuse a save anyway (409 `submitted`). A returned text is a draft again with the
  reviewer's note above it; the note stays until the text is sent again.
- A draft somebody else saved meanwhile (409 `stale-draft`) is not overwritten: the form
  keeps what was typed and offers "load theirs" or "save mine as the new draft".
- The details all languages share (level, minutes, prerequisites, labs, sources, tools) are a
  form while the Uzbek text was never published, and a read-only summary after (409
  `lesson-published`). History lists the published revisions; "restore" is refused by the API
  for a revision somebody else wrote (403), and the page says so.
- Images go through `POST /teach/media` (2 MB, PNG, JPEG or WebP) and are shown through the
  app's own `/api/media/[id]`. They pass a Server Action, so the web app raises
  `serverActions.bodySizeLimit` to 3 MB, as the admin app does: the default of 1 MB refused
  every image between 1 and 2 MiB.

— Why: brief point 4.
— Reverse: delete `/teach/content`, `lib/actions/teach.ts` and the `contentBlocks` and
`teach.editor` messages; the dependency on `@kubesec/content-editor` goes with them.

### D-19.82 — Visual lessons in the teacher's area: the list, and visual blocks in a text

- `/teach/content` lists the teacher's visual lessons (`GET /teach/visual-lessons`) with
  their state, and the home lists those with a working copy among the drafts. Each opens in
  the editor of D-19.85; the place that was kept for it (a constant in `lib/teach.ts` and a
  notice under the list) is gone.
- A `visual` block of a lesson's text is drawn by the reader's renderer
  (`components/visual/visual-embed.tsx`, D-19.76) on the teacher's pages too: in a sent text,
  in an earlier revision, and in the form's preview. The preview is a Client Component, so
  the page draws the visual lessons of the stored text on the server and hands them over by
  id (`ContentPreview` and `BlocksView` of the package take an optional `renderVisual`); one
  chosen in the form since is the card until the text is saved. They are read through the
  public route, so a visual lesson readers cannot have yet is the renderer's short note.

— Why: brief point 4; a teacher sees a visual block as readers will.
— Reverse: delete `components/teach/visual-lessons.tsx` and the `renderVisual` props.

### D-19.83 — The teacher's public page, the administrator's switch, fixtures and tests

- `/teach/profile`: an address (3 to 41 lower-case letters, digits and hyphens; "taken" is
  said at the field), a switch that shows the page (off by default), a photo (its alternative
  text is the teacher's name), and a plain text in uz, ru and en. A page an administrator
  took down says so above the form.
- `/teachers/[slug]` (public): photo or initials, name, text, published courses, the coming
  public live lessons. A language without a text shows the Uzbek one, marked with its
  language and a notice. The API answers 404 for a page that is not public or was taken
  down, so such a page is the not-found page and `noindex` is never needed on a page that
  shows. It is not in the sitemap: the API has no list of public teacher pages.
- Admin, a user's page: a box "Oʻqituvchining ommaviy sahifasi" for accounts with the
  teacher role, with "hide" (asks first) and "undo" (`POST /admin/teachers/{id}/hide`). Two
  buttons, not a switch: the API does not tell the panel whether a page is hidden now.
- Fixtures: `e2e/api/teach.ts` (home, texts with every state, visual list, profile, public
  page, `/e2e/teach` for what other people do) and additions to `e2e/api/classroom.ts`
  (progress routes, lab and quiz targets, announcements by author, a class that answers
  404). Their texts are placeholders. `e2e/routes.json` has a `role` field; the route-driven
  suites sign in with it. Projects `teach` and `teach-content`, anchored at their file names.

— Why: brief points 5 and 7.
— Reverse: delete the two pages, the admin box, the fixture file, the two specs and their
projects.

### D-19.84 — The editor of visual lessons is a package, `@kubesec/visual-editor`

- The editor moved from `apps/admin` (`components/visual`, `lib/visual.ts` and its unit tests)
  to `packages/visual-editor`, so the web app can give teachers the same editor inside
  `/teach`. A package of its own and not an entry of `@kubesec/visual-lesson`: the player's
  package keeps no dependency on the editor or on `@kubesec/content-editor`, so no page of a
  learner can pull editor code in. `@kubesec/visual-editor/logic` is the part without React
  (the document operations, the history, the state tones).
- The package knows no app. It gets as props:
  - `actions`: the Server Actions (`save`, `validate`, `reload`, `discard`, `submit`,
    `restore`, `exportFile`; `publish` and `returnDraft` are optional). `VisualCreate` takes
    `create` and an optional `importFile`. Optional follows the API: `/api/v1/teach/visual-lessons`
    has no publish, return, import or review route. Without an optional action its button,
    dialog or form is not drawn at all;
  - `hrefs` (`lesson`, `revision(id)`), `lessonHref(id)` of the create form, and `localeNames`;
  - `texts` in the shape `VisualEditorMessages`, as `@kubesec/content-editor` does it: the
    admin passes the `visuals` part of its messages with the language names, "Saving…" and the
    rich text words. `{name}` arguments are filled by the package; no text uses plurals;
  - `parts`: the app's own `Panel`, `Failure` (why an action failed), `ConfirmDialog`,
    `ReasonDialog` (only with `returnDraft`) and `UnsavedGuard`, so the editor looks and asks
    as the rest of each app does.
- `apps/admin/components/visual` keeps four thin files that pass the admin's actions,
  addresses, texts and components. Nothing changed for staff: the admin's browser tests of
  visual lessons pass as they were.
- The web app is not wired here (the teacher pages are another branch): it adds the package
  to its dependencies, to `transpilePackages` and as a `@source` line of its `globals.css`.

— Why: one editor for staff and teachers; two copies would drift.
— Reverse: move `packages/visual-editor/src` back under `apps/admin` and import the admin's
modules directly again.

### D-19.85 — Teachers edit their own visual lessons with the shared editor

- Pages: `/teach/content/visual/new` (a slug, then the editor) and
  `/teach/content/visual/[id]` (the editor, its preview, its history; `?revision=` shows a
  published revision under the history with the reader's player). They ask for the `teacher`
  role as the other teacher pages do; a bad id or a visual lesson of somebody else is the
  API's 404 and the not-found page.
- The editor is `@kubesec/visual-editor` (D-19.84), wired in one file
  (`components/teach/visual-editor.tsx`). Its actions (`lib/actions/teach-visual.ts`) call
  `/api/v1/teach/visual-lessons/…` only: create, read, validate, save with `baseUpdatedAt`,
  discard, submit, restore, export. `publish`, `returnDraft` and `importFile` are not passed,
  so the package draws no button, dialog or form for them. After "send to review" the API
  takes no change (409 `submitted`) and the editor says so in the admin's words.
- The package opens addresses with Next's own router and `<Link>`, which know no language:
  the wrapper gives it addresses with the page's language already in them.
- Parts: the teacher area's `Panel`, the web's `FormError`, a confirm dialog that stays open
  with the reason when its action is refused, and `components/teach/unsaved-guard.tsx`, the
  admin panel's guard with this app's dialog (a link, Back and Forward where the browser
  lets a page hold them, closing the tab). The lesson text editor uses the same guard now,
  in place of its `beforeunload` question alone.
- Texts: the web messages have `visualEditor`, a copy of the admin's `visuals` without the
  parts only staff see (list, review queue, import), with the admin's language names and
  "Saving…"; the guard's words are the admin's `form.unsaved`. No new wording.
- On the page of a revision two players stand on one page: the revision's step navigation is
  named with the revision ("Qadamlar: 1-nashr"), because two landmarks may not share a name.
- A teacher's own visual lesson, published or not, can be chosen in a `visual` block of a
  lesson's text and for a new lesson of kind `visual`: both lists are
  `GET /teach/visual-lessons`, and the API takes a visual lesson of the caller (backend
  D-253). Readers get it once an administrator has published both.
- No learner page loads the editor: in the build its chunk is named only by the manifests of
  the two `/teach/content/visual` pages, and a browser test reads every script the lesson
  page and the public visual page load.
- Fixtures: the teacher's routes are in `e2e/api/visual.ts` beside the administrator's, over
  the same list per signed-in person; `e2e/api/teach.ts` reads that list for the home and for
  a new lesson. Project `teach-visual`.

— Why: one editor for staff and teachers (D-19.84); a teacher's work goes through review.
— Reverse: delete the two pages, `components/teach/visual-editor.tsx`,
`lib/actions/teach-visual.ts`, the `visualEditor` messages and the dependency.

### D-19.89 — Security headers: where they are set

- `next.config.ts` of both apps sets what is the same everywhere, on every answer, static files
  too: `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`.
- `proxy.ts` sets the Content-Security-Policy and HSTS, because they depend on the environment and
  the images are built once for every domain. It now runs for everything but `/_next/` (and the
  test stream): pages, 404s, redirects, route handlers. The code is `@kubesec/auth/security-headers`.
- Pages get the policy of D-19.90. Answers that are not pages (route handlers, robots.txt, the
  sitemap) get core-api's policy, `default-src 'none'; frame-ancestors 'none'`. Next.js keeps a
  header the proxy has set and drops the handler's own of the same name, so the proxy's must not be
  the weaker one: the media handlers' `default-src 'none'` is inside it.
- The proxy does not run for the upload of a CTF file (`/api/ctf/challenges/<id>/attachments` of
  admin): Next.js keeps a copy of a body for the proxy and cuts it at 10 MB, and the files have up
  to 20 MiB. `next.config.ts` gives that route the same headers.
- `frame-ancestors 'none'` and no `X-Frame-Options`: every browser the apps support knows the first.

— Why: one place per app, and no answer without the headers.
— Reverse: the old matchers in the two `proxy.ts` files, without `headers()` in `next.config.ts`.

### D-19.90 — The pages' Content-Security-Policy

Scripts run by a nonce. Measured before choosing (`next build`, both apps): every route was rendered
per request already (`force-dynamic`, for the session and the run-time settings), except web's
`/_not-found`, the 404 outside the languages. So a nonce costs no page its cache; that 404 is now
rendered per request too. Hashes would have to list Next.js's inline scripts, which differ on every
page. The policy, the same on all pages of an app because a client-side navigation keeps the first
page's:

| Directive                                          | web                                               | admin    | Why it is wider than `'self'`                                                                                                           |
| -------------------------------------------------- | ------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `default-src`, `font-src`, `img-src`, `worker-src` | `'self'`                                          | `'self'` |                                                                                                                                         |
| `script-src`                                       | `'self' 'nonce-…' 'strict-dynamic'`               | the same | Next.js's inline scripts; the chunks they load. `'self'` is for browsers without `'strict-dynamic'`. `'unsafe-eval'` in `next dev` only |
| `style-src`                                        | `'self' 'unsafe-inline'`                          | the same | below                                                                                                                                   |
| `connect-src`                                      | `'self'` and the sockets' hosts                   | `'self'` | live chat and lab terminal                                                                                                              |
| `media-src`                                        | `'self' blob:`                                    | `'self'` | hls.js plays through a `blob:` address                                                                                                  |
| `frame-src`                                        | `www.youtube.com`, `www.youtube-nocookie.com`     | `'none'` | live lessons (core-api's address), recordings                                                                                           |
| `form-action`                                      | `'self'` and the origin of `AUTH_KEYCLOAK_ISSUER` | the same | Chrome checks a form's redirects too, and a sign-in form sent without JavaScript ends at Keycloak                                       |
| `object-src`, `base-uri`, `frame-ancestors`        | `'none'`                                          | `'none'` |                                                                                                                                         |

- `'unsafe-inline'` for styles, never for scripts. A run of the web, admin, labs and headers
  projects under a report-only `style-src 'self'` reported 4413 `style` attributes in the server's
  HTML (progress bars, grid sizes) and 201 `<style>` elements, made by xterm.js (the terminal) and
  by react-remove-scroll (every dialog and select). xterm.js cannot be given a nonce.
- The sockets: `KUBESEC_PUBLIC_API_URL` and `KUBESEC_TERMINAL_PUBLIC_URL` when both are set, else
  every host under the site's own (`wss://*.kubesec.uz`). kubesec-deploy puts the services there, so
  it sets neither, and the header does not carry the services' random labels (backend D-221).
- Not in the policy because it does not apply to them: BigBlueButton, the payment page and the
  certificates' signed links are opened as pages, not framed or fetched. Known limit: a checkout
  form sent without JavaScript would be redirected to the payment page and Chrome would stop it.
- A lesson video from another host needs that host in `media-src` and `connect-src`; core-api
  gives no `playback` address yet. The fake live provider's frame (`live.invalid`) is refused; it
  never showed anything.
- Tests: `e2e/tests/headers.spec.ts` (project `headers`) checks the headers and walks every route
  of `e2e/routes.json` in uz, ru and en with no violation; `watchErrors` fails the other projects on
  one. The checks load axe through the devtools protocol, because the policy refuses an added script.

— Why: a script that gets into a page does not run.
— Reverse: remove the header in `secured()`.

### D-19.91 — HSTS

The apps send `Strict-Transport-Security: max-age=31536000` when `AUTH_URL`, the site's public
address, is https; never by a request header. In production HAProxy replaces it with its own value
for every hostname, which adds `includeSubDomains` (backend D-279), so a browser sees one header.
The apps leave that out: it would bind hosts they do not serve.

— Why: the header also holds behind a proxy that does not set it, and local http stays usable.
— Reverse: remove the line in `secured()`; HAProxy still sends it.

### D-19.92 — Gitleaks allowlist

`.gitleaks.toml` extends the default rules with one exception: the made-up stream key in
`e2e/api/live.ts`, by rule, path and prefix. The full history of all branches has no other finding.

— Why: a scan that always reports a known false positive gets ignored.
— Reverse: delete the file.

### D-19.99 — busybox is updated on top of the pinned Node image

The final images run `apk upgrade` for `busybox`, `busybox-binsh` and `ssl_client` only. Trivy finds
CVE-2026-124747 (HIGH) in 1.38.0-r9 of the pinned Node image; Alpine's branch has the fix from r12.

— Why: there is no newer Node 22 image yet, and the three packages are the only HIGH findings left.
— Cost: these packages are not pinned; a rebuild without cache can bring a newer version of them.
— Reverse: delete the line when a newer Node image carries the fix.

### D-19.86 — Teachers see and choose what a lesson's YouTube video becomes

- Studio of a YouTube lesson: a card "Video on YouTube" under the settings. It shows the privacy
  that YouTube tells now (or that YouTube did not tell it), what the recording becomes after the
  lesson, whether that is the platform's setting or the lesson's own choice, and what it means for
  students in plain words. The meaning follows the select before it is saved. "Save" is a button
  and not the select itself, because after the lesson the change reaches YouTube at once.
- The same field stands in the web's schedule form and in the admin's schedule dialog, for YouTube
  only. Its empty value is the platform's setting, with the setting's value in the option.
- "Hide on YouTube" appears when the API says `canHide`. The dialog asks once; on air the API
  answers 409 `lesson-on-air`, the dialog shows its text, and the button becomes "Hide anyway"
  (`confirmLive`). The page does not decide by itself that a lesson is on air.
- The card streams in after the page, so the studio does not wait for YouTube. While a change
  waits for its first attempt, the card asks again every 6 seconds; later attempts are only named
  with their time.
- A key refused with `video-not-unlisted` shows the API's reason. For a planned lesson a button
  "Put the video right" saves the lesson without a change, which makes its video unlisted again
  (backend D-270), and asks for the key once more.
- `video-controls.tsx` and `after-lesson.tsx` exist twice, in web and admin, with the same
  `liveVideo` messages. A package for two small files would cost more than it saves.
- No design board: the parts are `Card`, `Badge`, `Field`, `Select`, `Dialog` as elsewhere in the
  studio.

— Why: the owner's decision of 2026-12-27 (backend D-273): a teacher must see which one applies.

### D-19.87 — Students are not promised a recording that will not come

`recordingExpected` of a lesson decides. When it is false, the lesson page says that the recording
is not shown on KubeSec, in the place of "being prepared" and of "will appear on this page"; the
studio's end dialog and the "Record" switch say the same to the teacher, and the admin table says
"Ended, recording private". A learner is not told about YouTube's privacy or who chose it.

### D-19.88 — The admin's live page: the setting, one lesson's video, and what YouTube refused

- A panel "YouTube videos after the lesson" under the provider panel holds the platform's setting;
  it is there only when YouTube is available.
- Each YouTube lesson names its choice under its state, and has a button "Video": a dialog with the
  controls of D-19.86. The dialog asks YouTube when it opens, not the page for every row (one quota
  unit each).
- Above the figures, only when there are any: the videos that YouTube has not changed, whether the
  server still tries or gave up, YouTube's own words, and "Try again".
- The table needs up to 890px with its buttons. Between 760px and 900px it now scrolls sideways;
  before, the buttons were cut off there (`DataTable` clips from 760px on).
- Fixtures: `e2e/api/live.ts` keeps a video per lesson with its choice and last change. Project
  `live-video`.

### D-19.93 — Signing up during the closed beta is a form of this app

While `KUBESEC_BETA_INVITE_ONLY=true` (`lib/beta.ts`, read per request), `/register` is not a way to
the identity server but our own form: invite code, name, email, language (backend D-289).
`/auth/start?mode=register` leads there too, so every button and old link works. The sign-in page
hides its "Sign up" tab by itself: it shows it only when the realm takes registrations.

- The answer page is the same whether or not the address had an account. It cannot offer "send
  again" and always says what to do when nothing comes: "Forgot password" sends a new link.
- A code that cannot be used has one text. Errors stand at their field; what was typed stays.
- The form is a POST also before its script runs, so no code or address gets into an address line or
  a log. For the same reason there is no link with the code in it.
- An account that nobody invited (backend D-290, code `invite-only`) lands on
  `/login?error=invite`: why, the way to the form, and "Sign out", without which another account
  could not come in.

— Rejected: showing the form on the identity server's theme (its registration is closed; it has no
page to put it on).

### D-19.94 — The web app vouches for the visitor's address

`lib/visitor.ts` sends core-api the last entry of `X-Forwarded-For`, which our proxy wrote, with
`KUBESEC_WEB_SECRET` as the proof (backend D-292). The entries before it are the visitor's own
words. Without the secret nothing is sent, and core-api counts all such requests together. The
sign-up is sent without the session of whoever is signed in.

### D-19.95 — Invite codes in the admin app, fixtures and tests

- `/users/invites` (button on the users page): the list, `/new`, and a page per code with who came
  in and "Revoke". No design board: the tables and panels of the users pages.
- The new code takes the place of the form, once, with "Copy" and the words that it will not be
  shown again. It is in the page's memory only, never in an address.
- With the beta off the list says that nobody needs a code; the settings page shows the switch.
- Tests: a fourth web server (port 3103) runs the same build with the beta on; project `beta`,
  fixtures `e2e/api/beta.ts`.

### D-19.96 — The feedback dialog

DECISION (2026-12-27, step 22, part 3; no design board) — A round 44px button at the bottom right,
under everything else that uses that corner, opens a dialog of `packages/ui` (a sheet on a phone):
the text, the page's address as it will be sent, an optional screenshot, and who will see it.

- The address is the path alone, with `…` for the code after `/join/` and `/verify/`. core-api drops
  the same again (backend D-295); the page does it so that the person sees what is sent.
- A chosen screenshot shows its name and no picture: the policy has no `blob:` in `img-src`
  (D-19.90), and one preview is no reason to change that.
- The text is never lost: a click beside the dialog does not close it, and a refusal, an expired
  session or a lost connection leave it in the form with the reason.
- `lib/visitor.ts` vouches for the visitor's address with `KUBESEC_WEB_SECRET` (backend D-296), the
  mechanism of the sign-up with a code.

### D-19.97 — Screens without the feedback button

DECISION (2026-12-27, step 22, part 3) — `offersFeedback` leaves it out where people work to the edges
of the screen: lessons (video, visual player, quiz), lab workspaces, a running exam, live rooms and
the studio, visual lessons, the teacher's editors, and the developers' pages.

- On every other page it lies over the content while one scrolls, and at the end of the page on no
  control: `e2e/tests/feedback.spec.ts` checks this for the routes of `e2e/routes.json` a visitor or
  a learner can open, on a phone and on a desktop.
  — Rejected: the button in the header or the footer (some screens have neither); moving it on lesson
  pages (every corner is used by something on a phone). Feedback about a lesson is sent from the
  course's page.

### D-19.98 — "Fikrlar" in the admin app

DECISION (2026-12-27, step 22, part 3; no design board) — `/feedback` looks like `/users`: search,
status and sender as links, a table. `/feedback/[id]` has the text, the details and the screenshot,
"done" or "open again", and delete, which asks first.

- Texts are React text with their line breaks, never markup; the page's address is a link to the
  site, unless a code was left out of it.
- The screenshot comes from `/api/feedback/{id}/screenshot`, which asks core-api with the
  administrator's own token and answers `private, no-store`. No image optimizer sees it.
- If the image cannot be deleted, core-api keeps the message and says so (backend D-297); the dialog
  closes and the page shows it.

### D-19.100 — The identity server's sign-in delays are built here

DECISION (2026-12-28; what they do: backend D-299) — `apps/auth-theme/sign-in-delays` is a small Java
extension of the identity server. The `auth-theme` image carries it as a second JAR beside the theme.

- Its rules (`SignInRules`, `Delays`) know nothing of the server and have unit tests, which run in the
  image's build: Java and Maven are not needed on a developer's machine. kubesec-deploy's
  `scripts/test-sign-in.sh` (part of `make test`) signs in at a real server with it.
- The extension point is internal to the server, so `keycloak.version` in `pom.xml` must be the version
  that runs; the same test checks this. An update of the server changes both.
- The sign-in page says the same for a wrong password and for an address that has to wait, now with what
  to do: wait 5 minutes or reset the password. Before, "temporarily blocked" told a stranger that the
  account exists. After too many wrong codes the text says so openly: that person has the password.
  — Why in this repository: the theme's image already goes into the server's extension directory, with the
  same tag and the same restart. — Rejected: an image and a repository of its own.

### D-19.101 — A malformed address is a 404 before Next.js sees it

DECISION (2026-12-28) — `instrumentation.ts` of both apps gives a request whose path does not decode
(`/uz/%E0%A4%A`) an address that no route has (`packages/auth/src/malformed-address.ts`). The visitor
gets the site's own not-found page in the language of the address, with status 404. In the admin app it
is a page without the panel (`app/malformed-address`), signed in or not.

- Next.js throws on such a path in several places, some before `proxy.ts` runs (`/api/…`, `/_next/…`,
  files). The old check in `proxy.ts` rewrote to a not-found address. That passed the browser tests, but
  the server in the production image still answered 500 for nearly all of them, so nothing here is a
  rewrite, and `scripts/smoke-test.sh` asks the image itself.
  — Rejected: refusing them in HAProxy (a bare page, and only in production); a server of our own around
  Next.js (the standalone output has none).
- Cost: it changes `http.Server.prototype.emit` of the process. A broken escape in the query is left
  alone; the pages handle it.

### D-19.102 — The password rule stands under the field

DECISION (2026-12-28; the rule: backend D-300) — The sign-up page and the page for a new password (after a
reset link, an invitation, or from the settings) say what a password has to be, in uz, ru and en
(`PasswordRule`, `ksPasswordRule`). The number is the realm's own, which the server gives to both pages;
a realm without a rule shows nothing.

- It stands beside the label, not in the `Field`'s `hint`: a hint is part of the label, so it would become
  part of the field's name, and it gives way to an error. This text describes the field
  (`aria-describedby`) and stays while the error says what was wrong.
- The page that asks for the e-mail of a reset has no password field and does not show it.
- No check in the browser: `minlength` would answer in the browser's language, not the page's.
- Test: `e2e/stack/password-rule.spec.ts`, at the real server in three languages.
- A leaked password (backend D-301) is refused with "too common and easy to guess. Choose another one."
  The old text spoke of a banned list, which does not say what to do.
