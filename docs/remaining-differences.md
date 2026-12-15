# Remaining differences (visual check)

Every designed route was screenshotted at 1440px and 390px and compared with
`design/screenshots/{desktop,mobile}/<Screen>.png` (`pnpm visual`, see the README). This list
covers every difference found. Each one is marked:

- **intentional**: agreed; the reference points to a section of [decisions.md](decisions.md);
- **to fix**: none remain. The issues found during the check are fixed (see the end of this file).

Compared against: design package v2.1 (`kubesec-ui-design`), prepared as decisions.md § Phase 5 →
Design package v2.1 describes: the v2 package with `<sc-for>` / `<sc-if>` converted in
`design/site/` and the Dashboard, Leaderboard, Playgrounds, Profile and Settings screenshots
rendered again. Rerun with `pnpm visual --design <design package folder>`.

"Δh" is the app's page height minus the design's.

This check was done on the mock version. The screens now show data from the API, and the admin
forms have more fields (see decisions.md § The real API), so the page heights below are out of date
for those screens. The comparison has not been repeated since, because the design package was not
at hand.

## Differences

| #   | Screens (width)                                        | Difference                                                                                                                                                                     | Status                                                               |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| 1   | Docs, Articles, Pricing, About, Community              | The footer is Main's footer (Oʻrganish / Amaliyot / Kompaniya), not the shorter Platforma / Kompaniya / Huquqiy one. Δh −27 (1440), −130 (390).                                | intentional: Agreed consistency changes → Public footer              |
| 2   | Courses, CourseDetail, ArticleDetail                   | These pages have the footer, which the design does not draw. Δh about +250 (1440), +365 (390).                                                                                 | intentional: Agreed consistency changes → Public footer              |
| 3   | Courses, CourseDetail                                  | One header everywhere: the page body starts 5px lower than in these two designs.                                                                                               | intentional: Agreed consistency changes → Public header              |
| 4   | Auth                                                   | No password field; the password is entered on Keycloak's page. Δh −95 (390). At 1440 the shorter form is centred, so it sits about 48px lower.                                 | intentional: Design gaps → Login and Register have no password field |
| 5   | Lesson (390)                                           | The player comes before the module list, and the poster title is 24px, not 40px.                                                                                               | intentional: Mobile → Lesson                                         |
| 6   | Lesson                                                 | With the dev stream set, the player shows the stream's time (`00:00 / 00:30`), not the drawn `00:24 / [MM:SS]`. Without `NEXT_PUBLIC_LESSON_HLS_URL` it shows the drawn state. | intentional: Learner app → Lesson                                    |
| 7   | Lab (390)                                              | The terminal is at least 640px tall.                                                                                                                                           | intentional: Mobile → Lab terminal                                   |
| 8   | Lab, Exam, Main hero (390)                             | xterm wraps long lines at the column edge (`pod-security.kub│ernetes.io`). The design's HTML wraps at word breaks.                                                             | intentional: Mobile → Lab terminal (xterm hard-wraps)                |
| 9   | Lab header                                             | Outline buttons have a pill radius; the design draws 10px here.                                                                                                                | intentional: Agreed consistency changes → Outline buttons            |
| 10  | Lesson, Notifications, cabinet header                  | Initials avatars are blue (`#2563EB`), not grey.                                                                                                                               | intentional: Agreed consistency changes → Avatar                     |
| 11  | ExamResult, Main, Courses and other text (mostly 390)  | Text uses ʻ (U+02BB) and ʼ (U+02BC), not `'`. These characters are a little narrower, so a few lines wrap differently, e.g. ExamResult (390) moves up 20px and then back.      | intentional: Copy → Message files                                    |
| 12  | Monospace text with oʻ/gʻ                              | JetBrains Mono has no ʻ glyph, so that one character comes from a fallback font.                                                                                               | intentional: Fonts (accepted)                                        |
| 13  | Dashboard                                              | Level glyphs follow the level; the design always draws `▮▮▯`.                                                                                                                  | intentional: Agreed consistency changes → Level glyphs               |
| 14  | All admin screens (390)                                | Below 1024px the sidebar becomes a top bar with a drawer. The design stacks the full sidebar above the page, so Δh is about −500.                                              | intentional: Mobile → Admin sidebar                                  |
| 15  | AdminCourseEditor, AdminExams, AdminContent            | Form fields take their own height; the design's 220px field leak is not reproduced. Δh −663 / −47 / −121 (1440).                                                               | intentional: Admin app → Design artifact not reproduced              |
| 16  | Dashboard, Leaderboard, Playgrounds, Profile, Settings | Against the v2.1 renders: Δh 0 at 1440; 0 / 0 / −2 / 0 / 0 at 390. What remains is the text and avatar items above.                                                            | intentional: see rows 10, 11 and 13                                  |
| 17  | Main, Courses (390)                                    | Up to 6px of drift, 1px at a time over a run of cards: fractional line heights round differently. Nothing is visible.                                                          | intentional: rendering, no change                                    |
| 18  | Exam (390)                                             | The terminal panel is at least 480px tall. The design's panel is only as tall as its text (232px), and xterm needs a fixed height. Δh +248.                                    | intentional: Phase 5 → Exam terminal height (approved)               |
| 19  | Lab header (390)                                       | The buttons keep one-line labels and wrap to a second row. The design squeezes them into two-line labels ("Qayta / boshlash") next to a wrapped status. Δh +56.                | intentional: Phase 5 → Lab header at 390px (approved)                |

## Fixed during the check

| Screens                    | Issue                                                                                                                                                     | Commit    |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| Main (390)                 | The "Jamoalar" table was 16px wider than its card and clipped the KURSLAR column. It now uses the design's flex rows (2:1:2) with ARIA table roles.       | `4381b1f` |
| CourseDetail, Lesson (390) | Long module titles wrapped: the chevron was wider than the design's (the design uses the browser's button font). Δh +390 → +370 (the rest is the footer). | `48b9137` |
| Notifications (390)        | Not a UI difference: the design's mobile renders are 390×900, and the comparison now uses that viewport.                                                  | —         |
| Lesson                     | The page crashed if the stream's duration arrived while another update was queued (for example a speed click). Found by the e2e suite.                    | `6cbd2c1` |
| Dashboard                  | The ▶ / ⌑ circles on the course and recommendation cards were 30px; the design's are 30px plus the border (32px). Δh −14 → 0 (390).                       | `4982495` |
| Playgrounds                | The tab strip was 52px (the cabinet's nav tabs); the design draws 49px here. The `>_` circle was 52px, not 54px. Δh +3 → 0 (1440).                        | `bb5bbe2` |
| All pages                  | Accessible names now include the visible text (WCAG 2.5.3, axe `label-content-name-mismatch`).                                                            | `cc42d5e` |
