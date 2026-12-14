# Design decisions and known differences

This file lists where the build intentionally differs from `design/`, and why.
Phase 5 (visual check) reports against this list.

## Agreed consistency changes

| Area            | Design                                    | Implementation                                                                                                                                                         |
| --------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Public header   | Varies by page (width, background, links) | One header everywhere: 1240px, `rgba(7,9,15,.9)`, links to `/play` and `/ctf`. Signed-out visitors go to `/login`.                                                     |
| Public footer   | Only on Main                              | The Main footer on all public pages, including Courses, CourseDetail and ArticleDetail. Checkout and 404 have no footer.                                               |
| Outline buttons | Several styles                            | One style: pill radius (999px), `#3A4458` border. Inputs keep a 10px radius. Lab solid buttons keep 10px (`shape="rounded"`).                                          |
| Avatar          | Grey and blue variants                    | One component, sizes kept per place. Initials use the blue style (`#2563EB`, white text) everywhere. Placeholder discs with no initials (author slots) keep `#1E3A8A`. |
| Textarea radius | 12px in two places                        | 10px, like inputs                                                                                                                                                      |
| Level glyphs    | Dashboard always shows `▮▮▯`              | Glyphs are computed from the level (`▮▯▯`, `▮▮▯`, `▮▮▮`)                                                                                                               |
| Logo ".uz"      | Blue on Auth only, green elsewhere        | Green everywhere (brand). The Auth mark keeps its own size, 32×36 (`size="2xl"`).                                                                                      |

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

- **AppHeader:** compact below 768px. The pill nav moves into a right-side drawer.
- **Admin sidebar:** a top bar with a left drawer below 1024px.
- **Lesson:** the video player comes first.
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
- **Forms without an API** post to no-op server actions: comments (Docs, ArticleDetail), contact
  (About), payment (Checkout), resend code (Verify). The reset flow goes forgot-password → verify
  → login.
- **Real contact values pending:** the community Telegram URL (the design's `#`) and the About
  contact email and Telegram (`[EMAIL]`, `[TELEGRAM]`) are one constant, `lib/mock/contact.ts`.
- **Community:** forum threads are not links (no forum screen).
- **Auth:** login, register, forgot-password and verify are separate routes with one layout. Login
  and register go through Keycloak; without it configured (local stub) they continue to `/learn`.
- **Login has no password field** (decided): the password is entered on Keycloak's page, so a field
  here would never be sent. Login is email (sent as `login_hint`) → "Kirish", plus GitHub and
  Telegram.

## Infrastructure

- **Docker image:** not built locally (no Docker daemon). It is verified in the first CI run.

## Later tasks

- **Keycloak login theme matching the Auth design.**

## Open questions

- **Register password field:** Register still shows "Parol" as designed. With Keycloak it is not sent
  either (the password is set on Keycloak's page). Remove it like on Login?
