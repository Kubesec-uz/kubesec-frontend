import type { Schemas } from "@kubesec/api-client";
import { board } from "./catalog.ts";
import { COURSE, COURSE_TITLE, grade, lessons, modules, questions } from "./course.ts";
import { Fail, UZBEK, id, notFound, page, perUser, signedIn, type router } from "./http.ts";
import { accountLocale, setAccountLocale } from "./oidc.ts";
import { legacyBlocks, sampleBlocks, words } from "./reading.ts";

/**
 * The signed-in learner's data, halfway through the design's course. Accounts whose name starts
 * with "oxir" (last) have one lesson left: completing it finishes the course (celebration test).
 */

const EXAM = id(0x5000);
const ATTEMPT = id(0x5001);
const DAY = 24 * 60 * 60 * 1000;

const LAST_LESSON = "enforce-audit-warn-rejimlari";
const almostDone = (email: string) => email.startsWith("oxir");

const stateOf = perUser((email) => ({
  done: new Set(
    (almostDone(email)
      ? lessons.filter(({ slug }) => slug !== LAST_LESSON)
      : lessons.slice(0, 4)
    ).map((lesson) => lesson.slug),
  ),
  /** KUBE points; completions add the backend's amounts (gamification::domain). */
  kube: 640,
  /** Certificates; "oxir" gets the course's when it finishes it (its exam counts as passed). */
  certificates: almostDone(email) ? [] : certificates(),
  /** Labs that were reported but not checked. */
  pending: new Set<string>(),
  /** Text lessons: the heading the reader was at (step 21). */
  anchors: new Map<string, string>(),
  quizAttempts: 0,
  quizBest: null as number | null,
  exam: { answers: new Map<string, string>(), startedAt: 0, submittedAt: 0 },
  // core-api renders a notification in the request's language when it is read (backend D-203);
  // the texts are its own (crates/notifications/src/texts.rs). Titles and names stay as written.
  notifications: (
    [
      [
        "certificate_issued",
        false,
        {
          uz: [
            "Sertifikat berildi",
            "«RBAC va ServiceAccount» kursi uchun sertifikat tayyor. Kod: KS-E2E1-TEST",
          ],
          ru: [
            "Сертификат выдан",
            "Сертификат за курс «RBAC va ServiceAccount» готов. Код: KS-E2E1-TEST",
          ],
          en: [
            "Certificate issued",
            "Your certificate for the “RBAC va ServiceAccount” course is ready. Code: KS-E2E1-TEST",
          ],
        },
      ],
      [
        "welcome",
        false,
        {
          uz: ["Xush kelibsiz!", "Hisobingiz yaratildi. Oʻqishni kurslar boʻlimidan boshlang."],
          ru: ["Добро пожаловать!", "Аккаунт создан. Начните обучение в разделе курсов."],
          en: ["Welcome!", "Your account has been created. Start learning in the courses section."],
        },
      ],
      [
        "payment_succeeded",
        true,
        {
          uz: [
            "Toʻlov qabul qilindi",
            "«Pro» tarifi (oylik) faollashtirildi. Summa: 149\u00a0000\u00a0soʻm.",
          ],
          ru: [
            "Платёж получен",
            "Тариф «Pro» (на месяц) активирован. Сумма: 149\u00a0000\u00a0сум.",
          ],
          en: ["Payment received", "The Pro plan (monthly) is now active. Amount: UZS 149,000."],
        },
      ],
      [
        "forum_reply",
        true,
        {
          uz: ["Forumda javob", "[FOYDALANUVCHI] savolingizga javob berdi"],
          ru: ["Ответ на форуме", "[FOYDALANUVCHI] ответил(а) на ваш вопрос"],
          en: ["Reply in the forum", "[FOYDALANUVCHI] replied to your question"],
        },
      ],
    ] as const
  ).map(([kind, read, texts], i) => ({
    id: id(0x610 + i),
    kind,
    texts,
    read,
    // core-api links a reply to its thread (notifications::domain::Message::link).
    link: kind === "forum_reply" ? `/community/threads/${id(0x311)}` : null,
    createdAt: `2026-12-0${4 - i}T09:00:00Z`,
  })),
  me: {
    displayName: "Aziza Namuna",
    headline: "DevOps muhandisi",
    city: "Toshkent",
    skills: ["RBAC", "NetworkPolicy", "Vault"],
  } as Schemas["UpdateMe"],
  settings: { locale: "uz", profilePublic: true } as Schemas["Settings"],
  preferences: [
    { key: "courses", email: true, telegram: false },
    { key: "reminders", email: true, telegram: false },
    { key: "community", email: false, telegram: false },
  ] as Schemas["Preference"][],
}));
type State = ReturnType<typeof stateOf>;

const itemOf = (state: State, lesson: Schemas["LessonOutline"]): Schemas["LearnItem"] => ({
  ...lesson,
  done: state.done.has(lesson.slug),
  pending: state.pending.has(lesson.slug),
});

function learnCourse(state: State): Schemas["LearnCourse"] {
  const percent = (items: Schemas["LearnItem"][]) =>
    Math.round((items.filter((item) => item.done).length / items.length) * 100);
  const all = modules.map((module) => {
    const items = module.lessons.map((lesson) => itemOf(state, lesson));
    const progress = percent(items);
    return { id: module.id, title: module.title, ...UZBEK, items, progress, started: progress > 0 };
  });
  return {
    slug: COURSE,
    code: "POD-210",
    title: COURSE_TITLE,
    ...UZBEK,
    progress: percent(all.flatMap((module) => module.items)),
    // As core-api (D-245): the durations of the lessons that are not done; a text lesson
    // without one counts by its words (here: a minute).
    remainingSeconds: all
      .flatMap((module) => module.items)
      .filter((item) => !item.done)
      .reduce((sum, item) => sum + (item.durationSeconds ?? (item.kind === "text" ? 60 : 0)), 0),
    modules: all,
  };
}

/** What a lesson without a text of its own answers in the fields of step 21. */
const NO_TEXT = {
  summary: "",
  content: [],
  blocks: [],
  goals: [],
  level: 2,
  prerequisites: [],
  prerequisitesText: [],
  sources: [],
  relatedLabs: [],
  lastChecked: null,
  toolVersions: [],
  anchor: null,
} satisfies Partial<Schemas["LessonView"]>;

/**
 * The text lesson of the course: every block of the reading set and the lesson's metadata. One
 * prerequisite is a lesson every learner here has done, the other one they have not. The source
 * is a real page of the Kubernetes documentation with its own title; the rest are placeholders.
 */
function textLesson(state: State, lesson: Schemas["LessonOutline"]) {
  const content = sampleBlocks({ withQuiz: true });
  const anchor = state.anchors.get(lesson.id);
  const prerequisite = (slug: string) => {
    const found = lessons.find((other) => other.slug === slug);
    if (!found) throw new Error(`no lesson ${slug}`);
    return { id: found.id, slug, title: found.title, done: state.done.has(slug) };
  };
  return {
    summary: words(14),
    content,
    blocks: legacyBlocks(content),
    goals: ["[MAQSAD] 1", "[MAQSAD] 2", "[MAQSAD] 3"],
    level: 2,
    prerequisites: [
      prerequisite("runasnonroot-va-runasuser"),
      prerequisite("privileged-baseline-restricted"),
    ],
    prerequisitesText: ["[OLDINDAN BILISH KERAK]"],
    sources: [
      {
        title: "Configure a Security Context for a Pod or Container",
        url: "https://kubernetes.io/docs/tasks/configure-pod-container/security-context/",
      },
    ],
    relatedLabs: [{ id: "pss-fix-privileged", title: "Privileged podni tuzating" }],
    lastChecked: "2026-12-20",
    toolVersions: [{ tool: "kubectl", version: "[VERSIYA]" }],
    // Only while the text still has that heading (D-245).
    anchor: content.some((block) => block.type === "heading" && block.id === anchor)
      ? (anchor ?? null)
      : null,
  } satisfies Partial<Schemas["LessonView"]>;
}

const dashboardCourse = (
  slug: string,
  title: string,
  level: number,
  plan: Schemas["Plan"],
  progress: number,
): Schemas["DashboardCourse"] => ({
  slug,
  title,
  level,
  plan,
  progress,
  author: "[MUALLIF]",
  ...UZBEK,
});

const certificate = (n: number, courseTitle: string): Schemas["MyCertificate"] => ({
  id: id(0x700 + n),
  code: n === 1 ? "KS-E2E1-TEST" : `KS-E2E${n}-TEST`,
  courseSlug: COURSE,
  courseTitle,
  issuedAt: "2026-11-20T09:00:00Z",
  pdfUrl: "http://127.0.0.1:4010/certificate.pdf",
  verifyUrl: `http://localhost:3100/verify/KS-E2E${n}-TEST`,
});
const certificates = () => [
  certificate(1, "RBAC va ServiceAccount"),
  certificate(2, "Kubernetes xavfsizlik asoslari"),
];

/** Points for a counted lesson, and the course bonus, as the backend gives them. */
const LESSON_POINTS: Partial<Record<Schemas["LessonKind"], number>> = {
  video: 10,
  text: 10,
  quiz: 20,
  lab: 30,
};
const COURSE_BONUS = 100;

/** A lesson counts for the first time: points, and when it was the last one, the certificate. */
function counted(state: State, lesson: Schemas["LessonOutline"]) {
  if (state.done.has(lesson.slug)) return;
  state.done.add(lesson.slug);
  state.kube += LESSON_POINTS[lesson.kind] ?? 0;
  if (lessons.every(({ slug }) => state.done.has(slug))) {
    state.kube += COURSE_BONUS;
    state.certificates.unshift({
      ...certificate(3, COURSE_TITLE),
      issuedAt: new Date().toISOString(),
    });
  }
}

const lessonById = (wanted: string | undefined) => {
  const lesson = lessons.find((item) => item.id === wanted);
  if (!lesson) throw notFound();
  return lesson;
};

const inCourse = (slug: string | undefined) => {
  if (slug !== COURSE) throw notFound();
};

function attempt(state: State): Schemas["Attempt"] {
  const { answers, startedAt, submittedAt } = state.exam;
  return {
    id: ATTEMPT,
    examId: EXAM,
    questions,
    answers: [...answers].map(([questionId, optionId]) => ({ questionId, optionId })),
    startedAt: new Date(startedAt).toISOString(),
    deadlineAt: new Date(startedAt + 30 * 60 * 1000).toISOString(),
    submittedAt: submittedAt ? new Date(submittedAt).toISOString() : null,
  };
}

function examResult(state: State): Schemas["AttemptResult"] {
  const { correct, total, score, review } = grade(state.exam.answers);
  const passed = score >= 60;
  return {
    attemptId: ATTEMPT,
    examTitle: `${COURSE_TITLE} — yakuniy imtihon`,
    correct,
    wrong: total - correct,
    total,
    score,
    passMark: 60,
    passed,
    durationSeconds: 754,
    kubeAwarded: passed ? 50 : null,
    review,
  };
}

/** The leaderboard's KUBE per period: the learner's and the four others' (catalog.ts's board). */
const PERIOD_KUBE: Record<string, { me: number; others: number[] }> = {
  week: { me: 120, others: [40, 80, 60, 95] },
  month: { me: 260, others: [300, 320, 150, 280] },
};

/** Accounts whose name starts with "yangi" (new) have not confirmed their e-mail. */
const confirmed = (email: string) => !email.startsWith("yangi");
/** Accounts whose name starts with "band" (busy) cannot enrol: the API answers 503 (rollback test). */
const busy = (email: string) => email.startsWith("band");
/** Who got the "confirm your e-mail" message again; a second request is too soon. */
const mailed = new Set<string>();

/** Checkout calls per user, for the tests (GET /e2e/checkouts in server.ts). */
export const checkoutCalls = new Map<string, number>();

/** A user's settings (the profile language among them), for the tests (GET /e2e/settings). */
export const settingsOf = (user: string) => stateOf(user).settings;

const LOCALES: readonly string[] = ["uz", "ru", "en"];

export function learner({ get, post, put, patch }: ReturnType<typeof router>) {
  const mine = (call: Parameters<typeof signedIn>[0]) => stateOf(signedIn(call));

  const profile = (call: Parameters<typeof signedIn>[0]): Schemas["Me"] => {
    const email = signedIn(call);
    const { me } = stateOf(email);
    return {
      id: id(0x400),
      email,
      displayName: me.displayName ?? "",
      headline: me.headline,
      city: me.city,
      githubUsername: me.githubUsername,
      skills: me.skills ?? [],
      emailVerified: confirmed(email),
      roles: ["student"],
      joinedAt: "2026-01-15T09:00:00Z",
    };
  };
  get("/api/v1/me", profile);
  patch("/api/v1/me", (call) => {
    Object.assign(mine(call).me, call.body);
    return profile(call);
  });
  get("/api/v1/me/stats", (call) => {
    signedIn(call);
    return { courses: 2, labs: 5, kube: mine(call).kube, ctfRank: 3 };
  });
  get("/api/v1/me/activity", ({ query }) => {
    const from = Date.parse(query.get("from") ?? "");
    const days = Math.round((Date.parse(query.get("to") ?? "") - from) / DAY) + 1;
    // Levels 0–4 with a count from each band (0, 1–2, 3–5, 6–9, 10+).
    const shade = [0, 1, 0, 2, 3, 0, 4];
    const counts = [0, 2, 4, 7, 12];
    return Array.from({ length: days }, (_, i) => {
      const level = shade[(i * 3 + 1) % 7] ?? 0;
      return {
        date: new Date(from + i * DAY).toISOString().slice(0, 10),
        count: counts[level] ?? 0,
        level,
      };
    });
  });
  get("/api/v1/me/achievements", () => [
    {
      code: "first-lab",
      title: "Birinchi lab",
      description: "Birinchi labni tugatdingiz",
      earnedAt: "2026-11-01T09:00:00Z",
    },
    {
      code: "streak-7",
      title: "7 kunlik seriya",
      description: "Ketma-ket 7 kun oʻqidingiz",
      earnedAt: null,
    },
  ]);
  get("/api/v1/me/certificates", (call) => mine(call).certificates);

  get("/api/v1/me/learning", (call) => {
    const course = learnCourse(mine(call));
    const active = [
      dashboardCourse(COURSE, COURSE_TITLE, 2, "pro", course.progress),
      dashboardCourse(
        "kubernetes-xavfsizlik-asoslari",
        "Kubernetes xavfsizlik asoslari",
        1,
        "free",
        82,
      ),
      dashboardCourse("networkpolicy-amalda", "NetworkPolicy amalda", 2, "pro", 12),
    ];
    return {
      active,
      done: [dashboardCourse("rbac-va-serviceaccount", "RBAC va ServiceAccount", 1, "free", 100)],
      saved: [
        dashboardCourse("cks-imtihoniga-tayyorgarlik", "CKS imtihoniga tayyorgarlik", 3, "pro", 0),
      ],
      next: {
        courseSlug: COURSE,
        lessonSlug: "enforce-audit-warn-rejimlari",
        title: "enforce, audit, warn rejimlari",
        moduleTitle: "3. Pod Security Admission",
        ...UZBEK,
        moduleLocale: "uz",
      },
      stats: { courses: 4, certificates: 2, videoSeconds: 43_200, labSeconds: 21_600 },
    };
  });
  get("/api/v1/me/recommendations", () => [
    {
      kind: "course",
      title: "Supply chain xavfsizligi",
      level: 2,
      slug: "supply-chain-xavfsizligi",
      ...UZBEK,
    },
    { kind: "lab", title: "Lab: NetworkPolicy default-deny", level: 2, slug: null, ...UZBEK },
    { kind: "path", title: "CKS tayyorgarlik yoʻli", level: 3, slug: null, ...UZBEK },
  ]);
  get("/api/v1/me/learning/courses/{slug}", (call) => {
    inCourse(call.params.slug);
    return learnCourse(mine(call));
  });
  get("/api/v1/me/learning/courses/{slug}/lessons/{lesson_slug}", (call) => {
    inCourse(call.params.slug);
    const state = mine(call);
    const index = lessons.findIndex((lesson) => lesson.slug === call.params.lesson_slug);
    const lesson = lessons[index];
    const parent = modules.find(({ lessons: items }) => items.some((item) => item === lesson));
    if (!lesson || !parent) throw notFound();
    const neighbour = (other: Schemas["LessonOutline"] | undefined) =>
      other ? itemOf(state, other) : null;
    return {
      lesson: itemOf(state, lesson),
      module: { id: parent.id, title: parent.title, ...UZBEK },
      previous: neighbour(lessons[index - 1]),
      next: neighbour(lessons[index + 1]),
      positionSeconds: 0,
      playback: null,
      ...UZBEK,
      ...(lesson.kind === "text" ? textLesson(state, lesson) : NO_TEXT),
    };
  });
  put("/api/v1/lessons/{id}/progress", (call) => {
    const state = mine(call);
    const lesson = lessonById(call.params.id);
    const { status, anchor } = call.body as Schemas["ProgressRequest"];
    if (anchor) state.anchors.set(lesson.id, anchor);
    const verified = lesson.kind === "video" || lesson.kind === "text";
    if (status === "completed" && verified) counted(state, lesson);
    if (status === "completed" && !verified) state.pending.add(lesson.slug);
    return {
      lessonId: lesson.id,
      status,
      verified,
      positionSeconds: 0,
      secondsWatched: 0,
      completedAt: status === "completed" ? new Date().toISOString() : null,
      // Only when the request had one (D-244).
      ...(anchor ? { anchor } : {}),
    };
  });
  get("/api/v1/lessons/{id}/quiz", (call) => {
    const { quizAttempts, quizBest } = mine(call);
    return {
      lessonId: lessonById(call.params.id).id,
      passMark: 60,
      attempts: quizAttempts,
      bestScore: quizBest,
      passed: (quizBest ?? 0) >= 60,
      questions,
    };
  });
  post("/api/v1/lessons/{id}/quiz/attempts", (call) => {
    const state = mine(call);
    const lesson = lessonById(call.params.id);
    const { answers } = call.body as Schemas["QuizSubmission"];
    const { correct, total, score, review } = grade(
      new Map(answers.map(({ questionId, optionId }) => [questionId, optionId])),
    );
    state.quizAttempts += 1;
    state.quizBest = Math.max(state.quizBest ?? 0, score);
    if (score >= 60) counted(state, lesson);
    return {
      attemptId: id(0x5100),
      passMark: 60,
      passed: score >= 60,
      correct,
      total,
      score,
      review: review.map(({ questionId, correct: right }) => ({ questionId, correct: right })),
    };
  });
  post("/api/v1/me/email-verification", (call) => {
    const email = signedIn(call);
    if (confirmed(email)) throw new Fail(409, "conflict");
    if (mailed.has(email)) throw new Fail(429, "rate-limited");
    mailed.add(email);
  });
  get("/api/v1/courses/{slug}/labs/{lab_slug}", (call) => {
    inCourse(call.params.slug);
    if (!confirmed(signedIn(call))) throw new Fail(403, "email-unverified");
    const lab = lessons.find(({ slug, kind }) => kind === "lab" && slug === call.params.lab_slug);
    if (!lab) throw notFound();
    return {
      lessonId: lab.id,
      slug: lab.slug,
      courseSlug: COURSE,
      courseCode: "POD-210",
      name: "Lab 03 · Privileged podni bloklash",
      title: "Privileged podni bloklang",
      ...UZBEK,
      description:
        "team-a namespaceʼida hozir har qanday pod ishga tushadi. Pod Security Admission yordamida uni restricted rejimga oʻtkazing.",
      steps: [
        {
          text: "Namespaceʼning joriy labelʼlarini koʻring.",
          command: "kubectl get ns team-a --show-labels",
        },
        {
          text: "restricted rejimni yoqing.",
          command: "kubectl label ns team-a pod-security.kubernetes.io/enforce=restricted",
        },
        {
          text: "Privileged pod endi rad etilishini tekshiring.",
          command: "kubectl apply -f privileged-pod.yaml -n team-a",
        },
      ],
      hint: "Namespace labelʼi: pod-security.kubernetes.io/enforce=restricted",
      files: [
        {
          name: "privileged-pod.yaml",
          content: [
            "apiVersion: v1",
            "kind: Pod",
            "metadata:",
            "  name: debug",
            "spec:",
            "  containers:",
            "    - name: debug",
            "      image: busybox:1.37.0",
            '      command: ["sleep", "3600"]',
            "      securityContext:",
            "        privileged: true",
          ].join("\n"),
        },
      ],
      template: null,
    };
  });

  get("/api/v1/courses/{slug}/exam", (call) => {
    inCourse(call.params.slug);
    const exam = call.user ? stateOf(call.user).exam : null;
    return {
      id: EXAM,
      courseSlug: COURSE,
      title: `${COURSE_TITLE} — yakuniy imtihon`,
      questionCount: questions.length,
      timeLimitSeconds: 30 * 60,
      passMark: 60,
      attemptsAllowed: 3,
      attemptsUsed: exam?.startedAt ? 1 : 0,
      openAttemptId: exam?.startedAt && !exam.submittedAt ? ATTEMPT : null,
      passed: false,
    };
  });
  post("/api/v1/exams/{id}/attempts", (call) => {
    const state = mine(call);
    state.exam.startedAt ||= Date.now();
    return attempt(state);
  });
  put("/api/v1/attempts/{id}/answers/{question_id}", (call) => {
    const { optionId } = call.body as Schemas["AnswerRequest"];
    mine(call).exam.answers.set(call.params.question_id ?? "", optionId);
    return undefined;
  });
  post("/api/v1/attempts/{id}/submit", (call) => {
    const state = mine(call);
    state.exam.submittedAt = Date.now();
    return examResult(state);
  });
  get("/api/v1/attempts/{id}/result", (call) => {
    const state = mine(call);
    if (call.params.id !== ATTEMPT) throw notFound();
    return examResult(state);
  });

  get("/api/v1/leaderboard", ({ user, query }) => {
    // All time: the learner third. The week and the month rank everyone differently (the learner
    // first, then fourth), so switching periods moves the places.
    const period = query.get("period") ?? "all";
    const score = PERIOD_KUBE[period] ?? { me: 640, others: board.map((row) => row.kube) };
    const me = { userId: id(0x400), displayName: "Aziza Namuna", kube: score.me, isMe: true };
    const others = board.map((row, i) => ({ ...row, kube: score.others[i] ?? row.kube }));
    const ranked = (user ? [...others, me] : others)
      .sort((a, b) => b.kube - a.kube)
      .map((row, i) => ({ ...row, rank: i + 1 }));
    const own = ranked.find((row) => row.isMe);
    const items = ranked.slice(0, Number(query.get("limit") ?? 50));
    return { items, me: own ? { kube: own.kube, rank: own.rank } : null, nextCursor: null };
  });
  get("/api/v1/me/notifications", (call) => {
    const { notifications } = mine(call);
    const shown = notifications.map(({ texts, ...item }) => {
      const [title, body] = texts[call.locale];
      return { ...item, title, body };
    });
    return {
      ...page(shown),
      unreadCount: notifications.filter((item) => !item.read).length,
    };
  });
  post("/api/v1/me/notifications/read", (call) => {
    const state = mine(call);
    state.notifications = state.notifications.map((item) => ({ ...item, read: true }) as never);
    return undefined;
  });
  get("/api/v1/me/settings", (call) => mine(call).settings);
  // The profile language is stored and returned, as core-api does (uz, ru or en). It goes on to
  // the account's `locale` when it changes the profile's or the account says another (D-218).
  patch("/api/v1/me/settings", (call) => {
    const body = call.body as Schemas["UpdateSettings"];
    if (body.locale != null && !LOCALES.includes(body.locale)) {
      throw new Fail(422, "validation", "locale: uz, ru or en");
    }
    const user = signedIn(call);
    const before = mine(call).settings.locale;
    const said = accountLocale(user);
    if (body.locale != null && (body.locale !== before || (said && said !== body.locale))) {
      setAccountLocale(user, body.locale);
    }
    return Object.assign(mine(call).settings, body);
  });
  get("/api/v1/me/notification-preferences", (call) => mine(call).preferences);
  put("/api/v1/me/notification-preferences", (call) => {
    const state = mine(call);
    const changed = call.body as Schemas["Preference"][];
    state.preferences = state.preferences.map(
      (known) => changed.find(({ key }) => key === known.key) ?? known,
    );
    return state.preferences;
  });
  get("/api/v1/me/subscription", () => ({
    plan: "pro",
    paidPlan: "pro",
    period: "monthly",
    priceTiyin: 100,
    status: "active",
    currentPeriodEnd: "2027-01-15T09:00:00Z",
  }));
  get("/api/v1/me/orders", () => [
    {
      id: id(0x801),
      plan: "pro",
      period: "monthly",
      provider: "payme",
      amountTiyin: 100,
      status: "paid",
      createdAt: "2026-12-15T09:00:00Z",
      paidAt: "2026-12-15T09:01:00Z",
    },
  ]);
  post("/api/v1/enrollments", (call) => {
    if (busy(signedIn(call))) throw new Fail(503, "unavailable");
    const { courseSlug } = call.body as Schemas["EnrollRequest"];
    if (courseSlug !== COURSE) throw notFound();
    return { courseSlug, startedAt: new Date().toISOString() };
  });
  post("/api/v1/checkout", (call) => {
    const user = signedIn(call);
    checkoutCalls.set(user, (checkoutCalls.get(user) ?? 0) + 1);
    const { provider, period } = call.body as Schemas["CheckoutRequest"];
    if (period === "yearly") throw new Fail(503, "unavailable");
    return {
      orderId: id(0x801),
      provider,
      amountTiyin: 100,
      redirectUrl: `http://localhost:3100/checkout/${id(0x801)}`,
    };
  });
}
