# Motion: review material

The motion work (decisions in [../decisions.md](../decisions.md), "Motion") can be reviewed in
three ways: the videos in this folder, the states page in the web app, and the measurements
before and after.

## Videos

Recorded by Playwright at 1440×900 (one at 390×844) with motion on, at a person's pace. The ring
is the recording's mouse pointer (a recording has no cursor); it is not part of the site.

| File                        | What it shows                                                                                                                                                                                                              |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `landing-hero.webm`         | The landing page's hero entrance and terminal demo (the reference's timing), then the sections rising as they scroll in and the leaderboard's scores counting up.                                                          |
| `register-dashboard.webm`   | Registering on the real stack: the sign-in theme's registration form (focus glow, typing), then the dashboard's entrance: stats rise, bars fill, the month grid fades in.                                                  |
| `course-lesson-points.webm` | Course page → enrol (optimistic toast) → the lesson → "Darsni tugatdim": the check is drawn, the points pop and count, the next lesson's link slides in → a video lesson from the sidebar → complete → the dashboard.      |
| `course-finished.webm`      | The last lesson of a course: +110 KUBE, confetti, the certificate card rising in the dialog; Esc closes it and focus returns.                                                                                              |
| `lab-states.webm`           | The lab with the mock session: a new environment's steps, a failed check (shake, hints), the commands, a passed check, the connection lost and back, the last five minutes and extending, time up and starting again.      |
| `admin-create-course.webm`  | Admin: row hover in the list, a new course, publishing refused in place, two modules from the dialog, a lesson in each (saved in place), dragging a module by its handle, Alt+↓, publishing, the unsaved-changes question. |
| `overlays.webm`             | Every kind of overlay on the states page: a dangerous dialog, a dialog opened from a menu item, the drawer, a menu, the tooltip, toasts (stacked, paused under the pointer, the rollback toast with its action).           |
| `overlays-390.webm`         | At 390 px: the dialog as a bottom sheet, the drawer, a header menu.                                                                                                                                                        |

To record them again (both apps built as for the browser suite, see [the README](../../README.md)):

```sh
cd e2e
pnpm videos --project=web --project=web-390 --project=admin
# register-dashboard needs the running stack of ../kubesec-deploy (make up there, with the
# current images); KUBESEC_DEPLOY_ENV names its .env when it is not ../kubesec-deploy/.env
pnpm videos --project=stack
```

Playwright writes VP8 at a high bitrate. The files here were re-encoded to VP9 (about a fifth of
the size, no visible difference) with ffmpeg, which is not a dependency of this repository:

```sh
ffmpeg -i in.webm -c:v libvpx-vp9 -crf 33 -b:v 0 -row-mt 1 -an out.webm
```

## States page

`/dev/states` in the web app (it exists in development and in builds with
`NEXT_PUBLIC_USE_MOCKS=true`; elsewhere it is a 404). Every shared component in every state, side
by side: rest, hover, focus-visible and pressed are forced with the site's own CSS rules (copied
to classes), so they look exactly as under the pointer. A switch shows the reduced-motion
variants. Further down: overlays and toasts to open, the route bar, skeletons, empty and error
states, the motion primitives with a replay button, the learning moments (check, points,
celebration, exam), lists, the admin table and drag-and-drop, the lab's states and the 404.

## Measurements

`baseline.json` was measured on the commit before the motion work (its app code is that of
`2495255`). `after.json` was measured at the end (`288dc29`). Both come from
`e2e/perf/measure.ts` (its header says how to run it). Sizes are gzip bytes; Lighthouse is the
median of three runs per page and setting.

### Bundle

| Measure                                       | Before  | After     | Change                      |
| --------------------------------------------- | ------- | --------- | --------------------------- |
| Shipped code, each module once: web JS        | 105,075 | 121,871   | +16,796                     |
| Shipped code: web CSS                         | 11,593  | 16,912    | +5,319                      |
| Shipped code: admin JS                        | 86,626  | 96,350    | +9,724                      |
| Shipped code: admin CSS                       | 8,828   | 12,933    | +4,105                      |
| **Both apps together**                        |         |           | **+35,944 (limit: +40 KB)** |
| First load, landing (JS + CSS)                | 262,793 | 274,569   | +11,776                     |
| First load, dashboard                         | 261,930 | 276,990   | +15,060                     |
| First load, lesson                            | 255,648 | 282,628   | +26,980                     |
| First load, admin overview                    | 246,092 | 262,342   | +16,250                     |
| All JS files on disk, web + admin (see below) | 993,509 | 1,173,430 | +179,921                    |

"Shipped code" (`e2e/perf/shipped.ts`) counts the client code of every route except `/dev`,
each module once, gzipped as one stream, plus all CSS. It is the limit's measure. "All JS
files on disk" gzips every file of `.next/static` on its own. That total counts the dev-only
states page (41.7 KB of web chunks, which no other route loads). It also counts Turbopack's
copies of small shared modules in each route's chunk (its `requestCost` trade-off), so a
module used by ten routes counts ten times. Nobody downloads that total.

### Lighthouse

No score changed. CLS is 0 on every page, before and after.

| Page           | Setting | Performance | Accessibility | LCP (ms)    | TBT (ms)  |
| -------------- | ------- | ----------- | ------------- | ----------- | --------- |
| landing        | mobile  | 99 → 99     | 100 → 100     | 923 → 947   | 133 → 136 |
| dashboard      | mobile  | 100 → 100   | 100 → 100     | 863 → 885   | 75 → 74   |
| lesson         | mobile  | 75 → 75     | 100 → 100     | 7371 → 7377 | 105 → 93  |
| admin overview | mobile  | 100 → 100   | 100 → 100     | 761 → 782   | 45 → 53   |
| landing        | desktop | 100 → 100   | 100 → 100     | 237 → 273   | 0 → 0     |
| dashboard      | desktop | 100 → 100   | 100 → 100     | 231 → 238   | 0 → 0     |
| lesson         | desktop | 96 → 96     | 100 → 100     | 1344 → 1344 | 0 → 0     |
| admin overview | desktop | 100 → 100   | 100 → 100     | 211 → 213   | 0 → 0     |

The lesson's mobile performance score was 75 before the motion work and is 75 after it (LCP
7.4 s both times). The motion work did not change it; finding its cause is a separate task.
