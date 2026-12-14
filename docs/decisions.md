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
- EmptyState. Its title "Hech narsa topilmadi" is new copy. The action "Filtrlarni tozalash" comes from Courses.
- Dropdown contents. Only the agreed items are used:
  - O'rganish: Kurslar, O'quv yo'llari, Darsliklar, Maqolalar
  - Amaliyot: Lab muhitlari, Serverlarim
  - CTF: Reyting, Musobaqalar
  - Kurslarim: Kurslarim, O'quv yo'llari, Lablar
  - Months: Yanvar … Dekabr. Years: 2025, 2026.
  - Mashhurlari: Mashhurlari, Yangilari, A–Z

  Dropdowns with no agreed content open no menu.

## Tokens

- `packages/tokens/src/design-tokens.json` is the design's `tokens.json`, unchanged.
- Values the design uses but does not name are in `extensions.json`. That file only adds keys.
- `generated/theme.css` is built from both files (`pnpm --filter @kubesec/tokens generate`).

## Copy

- **Message files:** Uzbek oʻ/gʻ use U+02BB (ʻ), and the tutuq belgisi uses U+02BC (ʼ). `scripts/normalize-uz.mjs` does this, with a loanword list for words such as Proʼga and Falcoʼni. Tests check the message files and `lib/mock`.
- **Other text:** placeholders (`[N]`, `[NARX]`, `[SANA]`, …) and all other text stay verbatim.

## Fonts

- **Families:** Inter 400–700, JetBrains Mono 400–700 and Space Grotesk 500–700. They are self-hosted from `packages/tokens/fonts`.
- **Added beyond the design's bundled fonts:** Inter 700 and JetBrains Mono 600/700, so bold text is real rather than synthesized.
- **Cyrillic:** Inter and JetBrains Mono have Cyrillic subsets, loaded only when needed through `unicode-range`.
- **Known gaps:**
  - JetBrains Mono has no ʻ (U+02BB) glyph, so monospace text falls back for that one character.
  - Space Grotesk has no Cyrillic, so Russian headings use the system sans-serif font.

## Open questions

- **"O'quv yo'llari"** has no designed screen. It links to `/courses?view=paths` for now.
- **Link targets with no dedicated screen:**
  - Footer: "Lablar" → `/play`, "Imtihonlar" → `/learn`, "CTF reyting" → `/ctf`.
  - Header: "Kompaniyalar uchun" → `/about`.
- **Admin "Imtihonlar":** the design only has `/exams/[id]`. The nav target is still to be decided.
- **Courses "Tarif" filter:** drawn with round boxes, but each option toggles on its own (multi-select).
