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

`baseline.json`: bundle sizes (gzip) of both apps and Lighthouse scores (mobile and desktop,
median of three runs) for landing, dashboard, lesson and admin overview, measured on the commit
before the motion work. `after.json`: the same at the end. Both by `e2e/perf/measure.ts` (its
header says how to run it).
