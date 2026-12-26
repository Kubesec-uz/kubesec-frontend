import { randomUUID } from "node:crypto";
import type { Schemas } from "@kubesec/api-client";
import { isLocale, locales, type Locale } from "@kubesec/i18n";
import { adminState } from "./admin.ts";
import { CLASS_CO, CLASS_TEACHER } from "./classroom.ts";
import { Fail, id, notFound, perUser, signedIn, type Call, type router } from "./http.ts";
import { LESSON } from "./live.ts";
import { rolesOf } from "./oidc.ts";
import { imageExists, storeImage } from "./pages.ts";
import { VISUAL } from "./visual.ts";

/**
 * The teacher's area (step 21): `GET /teach/home`, the texts of the lessons of a course the
 * teacher teaches, their visual lessons, their public page, and the administrator's switch that
 * hides it. Like core-api, every `/teach` route wants the `teacher` role and answers 403 to
 * everyone else, administrators too (backend D-255); a lesson of a course the teacher does not
 * teach is 404. Every teacher has their own copy. The texts are placeholders ("[MATN]"): the
 * real ones are written in the editor. Names of classes, students and live lessons are those of
 * the classroom and live fixtures.
 */

type Block = Schemas["PageBlock"];
type Revision = Schemas["Revision"];
type Draft = Schemas["ContentDraft"];
type Text = { working: Revision | null; revisions: Revision[] };
type Lesson = { id: string; kind: Schemas["LessonKind"]; slug: string; visualId?: string };
type Part = { id: string; title: string; lessons: Lesson[] };

const AT = "2026-12-01T09:00:00Z";
const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString();
/** The teacher's own id in the texts, and a colleague's. */
const ME = id(0x400);
const OTHER = id(0x7001);

export const TEACH = {
  course: id(0x7b00),
  /** A course some other teacher teaches: 404 for this one. */
  otherCourse: id(0x7b0f),
  module1: id(0x7b10),
  module2: id(0x7b11),
  /** Published in Uzbek (revision 2 the teacher's, revision 1 a colleague's); Russian returned. */
  published: id(0x7b01),
  /** The teacher's Uzbek draft, never published: its details can still be changed. */
  draft: id(0x7b02),
  /** A video lesson whose Uzbek text waits for review. */
  submitted: id(0x7b03),
  quiz: id(0x7b04),
  /** A lesson of another teacher's course. */
  foreign: id(0x7bf1),
  visualDraft: id(0x7c01),
  visualSubmitted: id(0x7c02),
} as const;

/** A public page that exists before any test: its address is taken. */
export const SEED_TEACHER = "namuna-oqituvchi";
/** A page an administrator took down. */
export const HIDDEN_TEACHER = "yashirilgan-oqituvchi";
export const REVIEW_NOTE = "[KOʻRIB CHIQUVCHI IZOHI]";

/** Later than every time given before, so that two saves never share an `updatedAt`. */
let last = 0;
function stamp() {
  last = Math.max(Date.now(), last + 1);
  return new Date(last).toISOString();
}

const paragraph = (text: string): Block => ({
  type: "richText",
  nodes: [{ kind: "p", content: [text] }],
});

function revision(
  content: Draft,
  state: Revision["state"],
  extra: Partial<Revision> = {},
): Revision {
  return {
    id: randomUUID(),
    state,
    number: null,
    title: content.title,
    summary: content.summary ?? "",
    blocks: content.blocks,
    goals: content.goals ?? [],
    prerequisitesText: content.prerequisitesText ?? [],
    shortTitle: content.shortTitle ?? null,
    slug: null,
    label: null,
    createdAt: AT,
    updatedAt: AT,
    createdBy: ME,
    updatedBy: ME,
    ...extra,
  };
}

const key = (lesson: string, locale: string) => `${lesson}:${locale}`;

type Profile = Schemas["OwnTeacherProfile"];
const emptyProfile = (): Profile => ({
  slug: null,
  public: false,
  hiddenByAdmin: false,
  photoMediaId: null,
  photoUrl: null,
  bio: {},
  updatedAt: null,
});

const stateOf = perUser(() => ({
  parts: [
    {
      id: TEACH.module1,
      title: "[MODUL 1]",
      lessons: [
        { id: TEACH.published, kind: "text", slug: "dars-1" },
        { id: TEACH.draft, kind: "text", slug: "dars-2" },
      ],
    },
    {
      id: TEACH.module2,
      title: "[MODUL 2]",
      lessons: [
        { id: TEACH.submitted, kind: "video", slug: "dars-3" },
        { id: TEACH.quiz, kind: "quiz", slug: "test-1" },
      ],
    },
  ] as Part[],
  texts: new Map<string, Text>([
    [
      key(TEACH.published, "uz"),
      {
        working: null,
        revisions: [
          revision(
            {
              title: "[DARS 1]",
              summary: "[QISQA TAVSIF]",
              goals: ["[MAQSAD 1]"],
              blocks: [
                { type: "heading", level: 2, id: "kirish", text: "[SARLAVHA]" },
                paragraph("[MATN, 2-NASHR]"),
                // A visual lesson everyone may read, and one that nobody may yet.
                { type: "visual", visualId: VISUAL.networkPolicy },
                { type: "visual", visualId: TEACH.visualDraft },
              ],
            },
            "published",
            { number: 2, publishedAt: "2026-12-03T09:00:00Z", publishedBy: OTHER },
          ),
          revision(
            { title: "[DARS 1]", summary: "", blocks: [paragraph("[MATN, 1-NASHR]")] },
            "superseded",
            {
              number: 1,
              publishedAt: "2026-12-02T09:00:00Z",
              publishedBy: OTHER,
              createdBy: OTHER,
              updatedBy: OTHER,
            },
          ),
        ],
      },
    ],
    [
      key(TEACH.published, "ru"),
      {
        working: revision(
          { title: "[УРОК 1]", summary: "", blocks: [paragraph("[ТЕКСТ]")] },
          "draft",
          { reviewNote: REVIEW_NOTE, returnedAt: "2026-12-05T09:00:00Z" },
        ),
        revisions: [],
      },
    ],
    [
      key(TEACH.draft, "uz"),
      {
        working: revision(
          { title: "[DARS 2]", summary: "", blocks: [paragraph("[MATN]")] },
          "draft",
        ),
        revisions: [],
      },
    ],
    [
      key(TEACH.submitted, "uz"),
      {
        working: revision(
          {
            title: "[DARS 3]",
            summary: "",
            blocks: [
              paragraph("[YUBORILGAN MATN]"),
              { type: "visual", visualId: VISUAL.networkPolicy },
            ],
          },
          "submitted",
          { submittedAt: "2026-12-06T09:00:00Z", submittedBy: ME },
        ),
        revisions: [],
      },
    ],
    [
      key(TEACH.quiz, "uz"),
      {
        working: null,
        revisions: [
          revision({ title: "[TEST 1]", summary: "", blocks: [] }, "published", {
            number: 1,
            publishedAt: AT,
            publishedBy: OTHER,
          }),
        ],
      },
    ],
  ]),
  metas: new Map<string, Schemas["LessonMeta"]>(),
  profile: emptyProfile(),
}));
type State = ReturnType<typeof stateOf>;

/** The public pages by their address, whoever's they are: `GET /teachers/{slug}` has no caller. */
const pagesBySlug = new Map<string, string>();

function textOf(state: State, lesson: string, locale: string): Text {
  const at = key(lesson, locale);
  const known = state.texts.get(at);
  if (known) return known;
  const created: Text = { working: null, revisions: [] };
  state.texts.set(at, created);
  return created;
}

const publishedOf = (text: Text) => text.revisions.find((one) => one.state === "published") ?? null;

function summaryOf(text: Text): Schemas["LocaleSummary"] {
  const published = publishedOf(text);
  const { working } = text;
  return {
    state: published ? "published" : working ? (working.state as "draft" | "submitted") : "missing",
    hasWorkingCopy: working !== null,
    submitted: working?.state === "submitted",
    publishedNumber: published?.number ?? null,
    title: working?.title ?? published?.title ?? null,
    updatedAt: working?.updatedAt ?? published?.updatedAt ?? null,
  };
}

const localesOf = (state: State, lesson: string): Schemas["ContentLocales"] => ({
  uz: summaryOf(textOf(state, lesson, "uz")),
  ru: summaryOf(textOf(state, lesson, "ru")),
  en: summaryOf(textOf(state, lesson, "en")),
});

const emptyMeta = (): Schemas["LessonMeta"] => ({
  level: null,
  durationSeconds: null,
  lastChecked: null,
  prerequisiteLessons: [],
  relatedLabs: [],
  sources: [],
  toolVersions: [],
});

/** As core-api: an image block answers with its address. */
const answered = (one: Revision): Revision => ({
  ...one,
  blocks: one.blocks.map((block): Block => {
    if (block.type === "image") return { ...block, mediaUrl: `/api/v1/media/${block.mediaId}` };
    // A published visual lesson is named by its slug and title (api/visual.ts has one).
    if (block.type === "visual" && block.visualId === VISUAL.networkPolicy) {
      return { ...block, slug: "network-policy", title: "[VIZUAL DARS]" };
    }
    return block;
  }),
});

/**
 * What core-api refuses with 422 and a JSON pointer, as far as the tests need it: a title that
 * is empty or too long, an image without `alt`, and (only here) the text "[422]", which stands
 * for any rule that only the API knows.
 */
function clean(body: Draft): Draft {
  const errors: Schemas["FieldError"][] = [];
  const refuse = (field: string, code = "invalid") =>
    errors.push({ field, code, message: `${field} is not valid` });
  const title = body.title.trim();
  if (title === "" || title.length > 200) refuse("/title", "length");
  body.blocks.forEach((block, i) => {
    for (const [field, value] of Object.entries(block)) {
      if (value === "[422]") refuse(`/blocks/${i}/${field}`);
    }
    if (block.type === "image" && block.alt.trim() === "") refuse(`/blocks/${i}/alt`, "length");
  });
  if (errors.length > 0) {
    const fail = new Fail(422, "validation", "The text has invalid fields");
    fail.problem.errors = errors;
    throw fail;
  }
  return { ...body, title };
}

const visuals = (): Schemas["VisualSummary"][] => [
  {
    id: TEACH.visualDraft,
    slug: "vizual-dars-1",
    title: "[VIZUAL DARS 1]",
    working: "draft",
    languages: { uz: true, ru: false, en: false },
    lessons: 0,
    publishedNumber: null,
    publishedAt: null,
    updatedAt: "2026-12-04T09:00:00Z",
  },
  {
    id: TEACH.visualSubmitted,
    slug: "vizual-dars-2",
    title: "[VIZUAL DARS 2]",
    working: "submitted",
    languages: { uz: true, ru: true, en: true },
    lessons: 1,
    publishedNumber: 1,
    publishedAt: "2026-12-02T09:00:00Z",
    updatedAt: "2026-12-05T09:00:00Z",
  },
];

/** The students who have done nothing for a while, with the days since their last work. */
const IDLE: { n: number; name: string; days: number; never?: boolean }[] = [
  { n: 0, name: "Bobur Aliyev", days: 4 },
  { n: 1, name: "Dilnoza Rustamova", days: 9 },
  { n: 2, name: "Eldor Qodirov", days: 20 },
  { n: 3, name: "Feruza Tursunova", days: 45, never: true },
];

const slugOf = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "dars";

/** The display name of a fixture account, as its ID token says it ("teacher 1a2b3c4d"). */
const nameOf = (user: string) => (user.split("@")[0] ?? "").split(".").filter(Boolean).join(" ");

function teacherPage(
  slug: string,
  name: string,
  profile: Profile,
  locale: Locale,
): Schemas["TeacherPage"] {
  const own = profile.bio[locale]?.trim() ? locale : profile.bio.uz?.trim() ? "uz" : null;
  return {
    slug,
    name,
    photoUrl: profile.photoUrl,
    bio: own ? (profile.bio[own] ?? null) : null,
    // The language the text is in; the server makes `localeFallback` of it.
    locale: own ?? locale,
    localeFallback: false,
    courses: [{ slug: "pod-security-standards", title: "Pod Security Standards" }],
    live: [
      {
        id: LESSON.mineBbb,
        title: "Sinf darsi (BigBlueButton)",
        startsAt: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
        durationMin: 90,
        state: "scheduled",
      },
    ],
  };
}

const seedProfile: Profile = {
  ...emptyProfile(),
  slug: SEED_TEACHER,
  public: true,
  bio: { uz: "[OʻQITUVCHI HAQIDA MATN]\n[IKKINCHI QATOR]" },
  updatedAt: AT,
};

type Control =
  /** Another person saves the working copy behind the open form's back. */
  | { action: "save"; lesson: string; locale: string }
  /** An administrator returns the submitted copy with a note. */
  | { action: "return"; lesson: string; locale: string; note: string }
  /** An administrator takes the teacher's page down, or lets it show again. */
  | { action: "hide"; hidden: boolean };

/** For the tests (`POST /e2e/teach?user=`): what other people do to a teacher's texts and page. */
export function teachControl(user: string, body: Control) {
  const state = stateOf(user);
  if (body.action === "hide") {
    state.profile.hiddenByAdmin = body.hidden;
    return { hidden: body.hidden };
  }
  const text = textOf(state, body.lesson, body.locale);
  if (body.action === "save") {
    text.working = revision(
      { title: "[BOSHQA ODAM SAQLAGAN]", blocks: [paragraph("[BOSHQA MATN]")] },
      "draft",
      { createdBy: OTHER, updatedBy: OTHER, updatedAt: stamp() },
    );
    return { updatedAt: text.working.updatedAt };
  }
  if (text.working?.state !== "submitted") throw new Fail(409, "not-submitted");
  Object.assign(text.working, {
    state: "draft",
    reviewNote: body.note,
    returnedAt: stamp(),
    updatedAt: stamp(),
  });
  return { updatedAt: text.working.updatedAt };
}

export function teach(routes: ReturnType<typeof router>) {
  const { get, post, put, patch, delete: remove } = routes;

  /** The caller's state; 403 without the `teacher` role, whoever asks. */
  const mine = (call: Call) => {
    const user = signedIn(call);
    if (!rolesOf(user).includes("teacher")) throw new Fail(403, "forbidden");
    return stateOf(user);
  };
  const lessonOf = (call: Call) => {
    const state = mine(call);
    const found = state.parts
      .flatMap((part) => part.lessons.map((lesson) => ({ lesson, part })))
      .find(({ lesson }) => lesson.id === call.params.id);
    // Also a lesson that exists in a course of another teacher (`TEACH.foreign`).
    if (!found) throw notFound();
    return { state, ...found };
  };
  const textAt = (call: Call) => {
    const { state, lesson } = lessonOf(call);
    if (!isLocale(call.params.locale)) throw new Fail(400, "bad-request");
    return { state, lesson, text: textOf(state, lesson.id, call.params.locale) };
  };
  const draftsOf = (state: State): Schemas["TeacherDraft"][] =>
    state.parts
      .flatMap((part) => part.lessons)
      .flatMap((lesson) =>
        locales.flatMap((locale): Schemas["TeacherDraft"][] => {
          const { working } = textOf(state, lesson.id, locale);
          // The copies this teacher wrote last (D-242), not a colleague's.
          if (!working || working.updatedBy !== ME) return [];
          return [
            {
              lessonId: lesson.id,
              courseId: TEACH.course,
              locale,
              title: working.title,
              state: working.state,
              reviewNote: working.reviewNote ?? null,
              updatedAt: working.updatedAt,
            },
          ];
        }),
      )
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  // ---- Home -------------------------------------------------------------------------------------

  get("/api/v1/teach/home", (call) => {
    const state = mine(call);
    const days = Number(call.query.get("days") ?? 7);
    if (!Number.isInteger(days) || days < 1 || days > 60) {
      const fail = new Fail(422, "validation");
      fail.problem.errors = [{ field: "days", code: "range", message: "days is 1 to 60" }];
      throw fail;
    }
    const live = (
      lesson: string,
      title: string,
      minutes: number,
      extra: Partial<Schemas["TeachLiveLesson"]> = {},
    ): Schemas["TeachLiveLesson"] => ({
      id: lesson,
      title,
      startsAt: new Date(Date.now() + minutes * 60 * 1000).toISOString(),
      durationMin: 90,
      state: "scheduled",
      access: "public",
      classId: null,
      className: null,
      ...extra,
    });
    const today = live(LESSON.mineYoutube, "Efir studiyasi sinovi (YouTube)", 20, {
      access: "class",
      classId: CLASS_TEACHER,
      className: "Kubernetes xavfsizligi",
    });
    return {
      classes: [
        {
          id: CLASS_TEACHER,
          name: "Kubernetes xavfsizligi",
          students: 5,
          averageProgress: 64,
          nextLive: today,
        },
        { id: CLASS_CO, name: "Tarmoq xavfsizligi", students: 5, averageProgress: 40 },
      ],
      live: {
        today: [today],
        upcoming: [live(LESSON.mineBbb, "Sinf darsi (BigBlueButton)", 3 * 24 * 60)],
      },
      toGrade: [
        {
          classId: CLASS_TEACHER,
          className: "Kubernetes xavfsizligi",
          students: 5,
          allowLate: false,
          assignment: {
            id: id(0xa301),
            kind: "lesson",
            title: "nmap bilan tarmoqni tahlil qilish",
            dueAt: daysAgo(3),
          },
          missing: [
            { id: id(0xa110), name: "Bobur Aliyev" },
            { id: id(0xa112), name: "Eldor Qodirov" },
          ],
        },
        {
          classId: CLASS_TEACHER,
          className: "Kubernetes xavfsizligi",
          students: 5,
          allowLate: true,
          assignment: {
            id: id(0xa302),
            kind: "lab",
            title: "Pod loglarini oʻqing",
            dueAt: daysAgo(1),
          },
          missing: [{ id: id(0xa113), name: "Feruza Tursunova" }],
        },
      ],
      stuck: IDLE.filter((student) => student.days >= days).map((student) => ({
        classId: CLASS_TEACHER,
        className: "Kubernetes xavfsizligi",
        student: { id: id(0xa110 + student.n), name: student.name },
        daysIdle: student.days,
        lastActivityAt: student.never ? null : daysAgo(student.days),
        assignment: {
          id: id(0xa301),
          kind: "lesson",
          title: "nmap bilan tarmoqni tahlil qilish",
          dueAt: daysAgo(3),
        },
      })),
      drafts: [
        ...draftsOf(state).map((draft): Schemas["TeachDraft"] => ({
          id: draft.lessonId,
          kind: "lesson",
          locale: draft.locale,
          title: draft.title,
          courseTitle: "[KURS 1]",
          state:
            draft.state === "submitted" ? "submitted" : draft.reviewNote ? "returned" : "draft",
          reviewNote: draft.reviewNote,
          updatedAt: draft.updatedAt,
        })),
        ...visuals().map((visual): Schemas["TeachDraft"] => ({
          id: visual.id,
          kind: "visual",
          locale: "uz",
          title: visual.title ?? visual.slug,
          courseTitle: null,
          state: visual.working === "submitted" ? "submitted" : "draft",
          reviewNote: null,
          updatedAt: visual.updatedAt ?? AT,
        })),
      ],
    };
  });

  // ---- The texts of lessons ---------------------------------------------------------------------

  get("/api/v1/teach/content", (call) => {
    const state = mine(call);
    return {
      drafts: draftsOf(state),
      courses: [
        {
          id: TEACH.course,
          slug: "kurs-1",
          code: "KURS-1",
          title: "[KURS 1]",
          modules: state.parts.map((part) => ({
            id: part.id,
            title: part.title,
            lessons: part.lessons.map((lesson) => ({
              id: lesson.id,
              kind: lesson.kind,
              slug: lesson.slug,
              locales: localesOf(state, lesson.id),
            })),
          })),
        },
      ],
    };
  });

  const lessonSummary = (call: Call): Schemas["LessonContentSummary"] => {
    const { state, lesson, part } = lessonOf(call);
    return {
      id: lesson.id,
      kind: lesson.kind,
      slug: lesson.slug,
      courseId: TEACH.course,
      courseSlug: "kurs-1",
      moduleId: part.id,
      ...(state.metas.get(lesson.id) ?? emptyMeta()),
      locales: localesOf(state, lesson.id),
    };
  };
  get("/api/v1/teach/content/lessons/{id}", lessonSummary);

  patch("/api/v1/teach/content/lessons/{id}/meta", (call) => {
    const { state, lesson } = lessonOf(call);
    // A teacher changes the shared details only while the Uzbek text is not published (D-242).
    if (publishedOf(textOf(state, lesson.id, "uz"))) throw new Fail(409, "lesson-published");
    const body = call.body as Schemas["LessonMetaPatch"];
    const meta = { ...(state.metas.get(lesson.id) ?? emptyMeta()) };
    const errors: Schemas["FieldError"][] = [];
    if (body.level !== undefined) meta.level = body.level;
    if (body.durationSeconds !== undefined) meta.durationSeconds = body.durationSeconds;
    if (body.lastChecked !== undefined) meta.lastChecked = body.lastChecked;
    if (body.prerequisiteLessons) meta.prerequisiteLessons = body.prerequisiteLessons as string[];
    if (body.relatedLabs) meta.relatedLabs = body.relatedLabs as string[];
    if (body.sources) {
      meta.sources = body.sources as Schemas["Source"][];
      meta.sources.forEach((source, i) => {
        if (!source.url.startsWith("https://")) {
          errors.push({ field: `/sources/${i}/url`, code: "https", message: "not https" });
        }
      });
    }
    if (body.toolVersions) meta.toolVersions = body.toolVersions as Schemas["ToolVersion"][];
    if (errors.length > 0) {
      const fail = new Fail(422, "validation");
      fail.problem.errors = errors;
      throw fail;
    }
    state.metas.set(lesson.id, meta);
    return lessonSummary(call);
  });

  post("/api/v1/teach/content/courses/{course_id}/lessons", (call) => {
    const state = mine(call);
    if (call.params.course_id !== TEACH.course) throw notFound();
    const body = call.body as Schemas["NewTeacherLesson"];
    const refuse = (field: string, code: string) => {
      const fail = new Fail(422, "validation");
      fail.problem.errors = [{ field, code, message: `${field} is not valid` }];
      return fail;
    };
    const part = state.parts.find((one) => one.id === body.moduleId);
    if (!part) throw refuse("/moduleId", "unknown-module");
    const title = body.title.trim();
    if (title === "" || title.length > 200) throw refuse("/title", "length");
    if (body.kind !== "text" && body.kind !== "visual") throw refuse("/kind", "kind");
    const visual = visuals().find((one) => one.id === body.visualId);
    if (body.kind === "visual" && !visual) throw refuse("/visualId", "unknown-visual");
    const slug = body.slug?.trim() || slugOf(title);
    if (state.parts.some((one) => one.lessons.some((lesson) => lesson.slug === slug))) {
      throw new Fail(409, "slug-taken");
    }
    const created: Lesson = {
      id: randomUUID(),
      kind: body.kind,
      slug,
      ...(visual ? { visualId: visual.id } : {}),
    };
    part.lessons.push(created);
    // The title is the Uzbek draft's: the lesson is not visible until that is published.
    textOf(state, created.id, "uz").working = revision({ title, blocks: [] }, "draft", {
      createdAt: stamp(),
      updatedAt: stamp(),
    });
    return { id: created.id };
  });

  get("/api/v1/teach/content/lessons/{id}/{locale}", (call) => {
    const { text } = textAt(call);
    const published = publishedOf(text);
    return {
      working: text.working ? answered(text.working) : null,
      published: published ? answered(published) : null,
      revisions: text.revisions.map(
        ({ id: revisionId, number, state, publishedAt, publishedBy }) => ({
          id: revisionId,
          number: number ?? 0,
          state,
          publishedAt: publishedAt ?? AT,
          publishedBy,
        }),
      ),
    };
  });

  put("/api/v1/teach/content/lessons/{id}/{locale}/draft", (call) => {
    const { text } = textAt(call);
    const body = call.body as Draft;
    // A teacher cannot save a submitted copy (D-242).
    if (text.working?.state === "submitted") throw new Fail(409, "submitted");
    const base = body.baseUpdatedAt ?? null;
    if ((text.working?.updatedAt ?? null) !== base) throw new Fail(409, "stale-draft");
    const content = clean(body);
    const now = stamp();
    text.working = revision(content, "draft", {
      id: text.working?.id ?? randomUUID(),
      createdAt: text.working?.createdAt ?? now,
      updatedAt: now,
      // Saving a returned copy keeps the reviewer's note until it is sent again.
      reviewNote: text.working?.reviewNote ?? null,
      returnedAt: text.working?.returnedAt ?? null,
    });
    return answered(text.working);
  });

  remove("/api/v1/teach/content/lessons/{id}/{locale}/draft", (call) => {
    const { text } = textAt(call);
    if (!text.working) throw notFound();
    if (text.working.state === "submitted") throw new Fail(409, "submitted");
    text.working = null;
  });

  post("/api/v1/teach/content/lessons/{id}/{locale}/submit", (call) => {
    const { text } = textAt(call);
    if (!text.working) throw new Fail(409, "no-draft");
    if (text.working.state === "submitted") throw new Fail(409, "submitted");
    const now = stamp();
    Object.assign(text.working, {
      state: "submitted",
      submittedAt: now,
      submittedBy: ME,
      updatedAt: now,
      reviewNote: null,
      returnedAt: null,
    });
    return answered(text.working);
  });

  const revisionOf = (call: Call) => {
    const { text } = textAt(call);
    const found = text.revisions.find((one) => one.id === call.params.rev);
    if (!found) throw notFound();
    return { text, found };
  };
  get("/api/v1/teach/content/lessons/{id}/{locale}/revisions/{rev}", (call) =>
    answered(revisionOf(call).found),
  );
  post("/api/v1/teach/content/lessons/{id}/{locale}/revisions/{rev}/restore", (call) => {
    const { text, found } = revisionOf(call);
    // Only a revision the teacher wrote (D-242).
    if (found.createdBy !== ME) throw new Fail(403, "forbidden");
    if (text.working?.state === "submitted") throw new Fail(409, "submitted");
    const now = stamp();
    text.working = revision(
      { title: found.title, summary: found.summary, blocks: found.blocks, goals: found.goals },
      "draft",
      { createdAt: now, updatedAt: now },
    );
    return answered(text.working);
  });

  post("/api/v1/teach/media", (call) => {
    mine(call);
    return storeImage(call);
  });

  // ---- Visual lessons (the list; the editor's routes come with the editor) --------------------

  get("/api/v1/teach/visual-lessons", (call) => {
    mine(call);
    return visuals();
  });

  // ---- The public page ------------------------------------------------------------------------

  get("/api/v1/teach/profile", (call) => mine(call).profile);
  put("/api/v1/teach/profile", (call) => {
    const user = signedIn(call);
    const state = mine(call);
    const body = call.body as Schemas["TeacherProfileForm"];
    const errors: Schemas["FieldError"][] = [];
    const refuse = (field: string, code: string) =>
      errors.push({ field, code, message: `${field} is not valid` });
    if (!/^[a-z0-9][a-z0-9-]{2,40}$/.test(body.slug)) refuse("/slug", "slug");
    for (const locale of locales) {
      if ((body.bio?.[locale] ?? "").length > 1000) refuse(`/bio/${locale}`, "length");
    }
    if (body.photoMediaId && !imageExists(body.photoMediaId)) refuse("/photoMediaId", "unknown");
    if (errors.length > 0) {
      const fail = new Fail(422, "validation");
      fail.problem.errors = errors;
      throw fail;
    }
    const holder = pagesBySlug.get(body.slug);
    const reserved = body.slug === SEED_TEACHER || body.slug === HIDDEN_TEACHER;
    if (reserved || (holder && holder !== user)) throw new Fail(409, "slug-taken");
    if (state.profile.slug) pagesBySlug.delete(state.profile.slug);
    pagesBySlug.set(body.slug, user);
    state.profile = {
      ...state.profile,
      slug: body.slug,
      public: body.public ?? false,
      photoMediaId: body.photoMediaId ?? null,
      photoUrl: body.photoMediaId ? `/api/v1/media/${body.photoMediaId}` : null,
      bio: body.bio ?? {},
      updatedAt: stamp(),
    };
    return state.profile;
  });

  // No account needed. 404 unless the page is public and not taken down (D-259).
  get("/api/v1/teachers/{slug}", (call) => {
    const { slug } = call.params;
    if (slug === SEED_TEACHER) {
      return teacherPage(SEED_TEACHER, "[ISM FAMILIYA]", seedProfile, call.locale);
    }
    const user = slug ? pagesBySlug.get(slug) : undefined;
    const profile = user ? stateOf(user).profile : null;
    if (!user || !slug || !profile?.public || profile.hiddenByAdmin) throw notFound();
    return teacherPage(slug, nameOf(user), profile, call.locale);
  });

  // The administrator's switch. It names a user of the admin fixture's list; what it changes for
  // a teacher of the web fixture is set by the tests through `/e2e/teach` (`teachControl`).
  post("/api/v1/admin/teachers/{user_id}/hide", (call) => {
    const user = signedIn(call);
    if (!user.startsWith("admin")) throw new Fail(403, "forbidden");
    const found = adminState(user).users.find((item) => item.id === call.params.user_id);
    if (!found?.identity?.roles.includes("teacher")) throw notFound();
    return { hidden: (call.body as Schemas["TeacherPageHidden"]).hidden };
  });
}
