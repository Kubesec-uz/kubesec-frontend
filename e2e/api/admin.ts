import type { Schemas } from "@kubesec/api-client";
import type { Locale } from "@kubesec/i18n";
import { Fail, id, notFound, page, perUser, signedIn, type Call, type router } from "./http.ts";

/** The admin API with the copy of the design (Admin*.dc.html). Every admin changes their own copy. */

const AT = "2026-12-01T09:00:00Z";
const name = "[ISM FAMILIYA]";

const user = (
  n: number,
  plan: Schemas["Plan"],
  status: Schemas["AccountStatus"],
  roles: Schemas["Role"][] = [],
): Schemas["AdminUserDetail"] => ({
  id: id(0x7000 + n),
  displayName: `${name} ${n}`,
  email: `namuna${n}@example.test`,
  plan,
  status,
  registeredAt: AT,
  identity: {
    enabled: status !== "blocked",
    emailVerified: status !== "invited",
    twoFactor: false,
    roles,
    sessions: [
      { clients: ["kubesec-web"], ipAddress: "192.0.2.1", lastAccessAt: AT, startedAt: AT },
    ],
  },
  invitedAt: status === "invited" ? AT : null,
  blockedAt: status === "blocked" ? AT : null,
  blockedReason: status === "blocked" ? "[SABAB]" : null,
  learning: { courses: 2, coursesCompleted: 1, labsCompleted: 3 },
  payments: [],
});

const lesson = (
  n: number,
  kind: Schemas["LessonKind"],
  slug: string,
  title: string,
): Schemas["AdminLesson"] => ({ id: id(0x7200 + n), kind, slug, title });

const course = (
  n: number,
  slug: string,
  code: string,
  title: string,
  level: number,
  status: Schemas["ContentStatus"],
  modules: Schemas["AdminModule"][] = [],
): Schemas["AdminCourseDetail"] => ({
  id: id(0x7100 + n),
  slug,
  code,
  title,
  level,
  status,
  modules,
  students: 40 - n,
  updatedAt: AT,
  publishedAt: status === "published" ? AT : null,
  plan: "pro",
  tag: "practical",
  cover: "blue",
  blurb: "",
  summary: "",
  description: "Podlarni xavfsiz sozlashni oʻrganing.",
  topics: ["securityContext", "PSA"],
  outcomes: ["Restricted profilni qoʻllash"],
  authors: [{ name: "[MUALLIF]", role: "[LAVOZIM]" }],
  hasCertificate: true,
  featuredRank: null,
});

const question = (
  n: number,
  text: string,
  options: string[],
  correctIndex: number,
): Schemas["AdminQuestionItem"] => ({
  id: id(0x7400 + n),
  text,
  options,
  correctIndex,
  hint: null,
});

const payment = (
  n: number,
  period: Schemas["Period"],
  provider: Schemas["Provider"],
  status: Schemas["OrderStatus"],
): Schemas["AdminPayment"] => ({
  id: id(0x7500 + n),
  userId: id(0x7001),
  userName: `${name} 1`,
  plan: "pro",
  period,
  provider,
  status,
  amountTiyin: 100_00,
  createdAt: AT,
});

const article = (
  n: number,
  slug: string,
  title: string,
  tag: Schemas["ArticleTag"],
  status: Schemas["ArticleStatus"],
  publishedAt: string | null,
): Schemas["AdminArticleDetail"] => ({
  article: { id: id(0x7600 + n), slug, title, tag, status, publishedAt, authorName: "[MUALLIF]" },
  excerpt: "[QISQA MAZMUN]",
  readMinutes: 1,
  blocks: [
    { type: "h2", text: "Kirish" },
    { type: "p", text: "[Maqola matni]" },
  ],
});

const stateOf = perUser(() => ({
  next: 0x8000,
  users: [
    user(1, "pro", "active", ["teacher"]),
    user(2, "free", "active"),
    user(3, "team", "active", ["teacher", "content-editor"]),
    user(4, "free", "blocked", ["teacher"]),
    user(5, "pro", "invited", ["teacher"]),
  ],
  courses: [
    course(
      1,
      "kubernetes-xavfsizlik-asoslari",
      "K8S-101",
      "Kubernetes xavfsizlik asoslari",
      1,
      "published",
    ),
    course(2, "pod-security-standards", "POD-210", "Pod Security Standards", 2, "published", [
      {
        id: id(0x7301),
        title: "1. Kirish",
        lessons: [
          lesson(1, "video", "pod-hujum-yuzasi", "Pod hujum yuzasi"),
          lesson(2, "text", "konteynerdan-qochish", "Konteynerdan qochish misollari"),
        ],
      },
      {
        id: id(0x7302),
        title: "2. securityContext",
        lessons: [
          lesson(3, "video", "runasnonroot", "runAsNonRoot va runAsUser"),
          lesson(4, "lab", "pod-security-01", "Lab 01: rootʼni taqiqlash"),
        ],
      },
      {
        id: id(0x7303),
        title: "3. Pod Security Admission",
        lessons: [lesson(5, "quiz", "modul-testi", "Modul testi")],
      },
    ]),
    course(3, "vault-bilan-secretlar", "SEC-230", "Vault bilan secretlar", 2, "draft"),
    course(4, "cks", "CKS-400", "CKS imtihoniga tayyorgarlik", 3, "review"),
  ],
  contents: new Map<string, Schemas["AdminLessonContent"]>([
    [id(0x7201), { kind: "video", durationSeconds: 401 }],
    [
      id(0x7202),
      {
        kind: "text",
        blocks: [
          { type: "h2", id: "kirish", text: "Kirish" },
          { type: "p", content: ["Buyruq: ", { code: "kubectl get pods" }] },
        ],
      },
    ],
    [id(0x7203), { kind: "video", durationSeconds: 313 }],
    [
      id(0x7204),
      {
        kind: "lab",
        name: "Lab 01",
        description: "Podni root boʻlmagan foydalanuvchi bilan ishga tushiring.",
        hint: "",
        steps: [{ text: "Manifestni oʻzgartiring", command: "kubectl apply -f pod.yaml" }],
        files: [{ name: "pod.yaml", content: "kind: Pod" }],
        template: null,
      },
    ],
    [
      id(0x7205),
      {
        kind: "quiz",
        passMark: 60,
        questions: [
          { text: "Root kerakmi?", options: ["Ha", "Yoʻq"], correctIndex: 1, hint: null },
        ],
      },
    ],
  ]),
  exams: [
    {
      id: id(0x7701),
      courseId: id(0x7102),
      title: "POD-210 yakuniy imtihoni",
      status: "published",
      settings: { timeLimitSeconds: 5400, passMark: 70, attemptsAllowed: 3 },
      questions: [
        question(
          1,
          "Qaysi Pod Security profili privileged konteynerlarni taqiqlaydi, lekin rootʼga ruxsat beradi?",
          ["privileged", "baseline", "restricted", "Hech biri"],
          1,
        ),
      ],
    },
    {
      id: id(0x7702),
      courseId: id(0x7101),
      title: "[IMTIHON]",
      status: "draft",
      settings: { timeLimitSeconds: 3600, passMark: 70, attemptsAllowed: null },
      questions: [],
    },
  ] as Schemas["AdminExamDetail"][],
  articles: [
    article(1, "xatolar", "5 ta keng tarqalgan xato sozlama", "security", "published", AT),
    article(
      2,
      "argocd",
      "ArgoCD bilan GitOps",
      "devops",
      "scheduled",
      new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    ),
    article(3, "falco", "Falco qoidalarini yozish", "kubernetes", "draft", null),
  ],
  payments: [
    payment(1, "monthly", "payme", "paid"),
    payment(2, "yearly", "click", "pending"),
    payment(3, "monthly", "payme", "cancelled"),
    payment(4, "monthly", "payme", "refunded"),
  ],
  refunds: new Map<string, Schemas["PaymentRefund"][]>(),
  exports: [] as Schemas["Export"][],
}));
type State = ReturnType<typeof stateOf>;
/** An administrator's copy, for the fixtures that hang on its courses and users (`content.ts`). */
export const adminState = stateOf;

function find<T>(items: T[], wanted: string | undefined, key: (item: T) => string): T {
  const item = items.find((candidate) => key(candidate) === wanted);
  if (!item) throw notFound();
  return item;
}

export function admin(routes: ReturnType<typeof router>) {
  /** The caller's state; like core-api, only for people with the role. */
  const admins = (call: Call): State => {
    const caller = signedIn(call);
    if (!caller.startsWith("admin")) throw new Fail(403, "forbidden");
    return stateOf(caller);
  };
  const userOf = (call: Call) => find(admins(call).users, call.params.id, (item) => item.id);
  const courseOf = (call: Call) => find(admins(call).courses, call.params.id, (item) => item.id);
  const examOf = (call: Call) => find(admins(call).exams, call.params.id, (item) => item.id);

  routes.get("/api/v1/admin/overview", (call) => ({
    users: admins(call).users.length,
    activeSubscriptions: 3,
    revenueTiyin30d: 300_00,
    labSessions: null,
    signupsByMonth: [60, 90, 75, 120, 110, 140, 130, 165, 150, 170, 160, 180].map((count, i) => ({
      count,
      month: `2026-${String(i + 1).padStart(2, "0")}`,
    })),
    recentEvents: [
      { kind: "payment", text: "[FOYDALANUVCHI] Pro obunasini oldi", at: AT },
      { kind: "content", text: "Yangi maqola nashr qilindi", at: AT },
    ],
  }));

  // Users
  routes.get("/api/v1/admin/users", (call) => {
    const [q, plan, status] = ["q", "plan", "status"].map((key) => call.query.get(key));
    return page(
      admins(call).users.filter(
        (item) =>
          (!q || `${item.displayName} ${item.email}`.toLowerCase().includes(q.toLowerCase())) &&
          (!plan || item.plan === plan) &&
          (!status || item.status === status),
      ),
    );
  });
  routes.post("/api/v1/admin/users", (call) => {
    const state = admins(call);
    const body = call.body as Schemas["CreateUser"];
    if (state.users.some((item) => item.email === body.email)) {
      throw new Fail(409, "conflict", "an account with this e-mail address exists");
    }
    // core-api refuses a language it does not know (the JSON body does not parse).
    if (body.locale && !["uz", "ru", "en"].includes(body.locale)) {
      throw new Fail(422, "validation");
    }
    const created = {
      ...user(state.next++ - 0x7000, "free", "invited"),
      displayName: `${body.firstName} ${body.lastName}`,
      email: body.email,
    };
    if (created.identity) created.identity.roles = body.roles ?? [];
    state.users.unshift(created);
    return { id: created.id, inviteSent: true };
  });
  routes.get("/api/v1/admin/users/{id}", userOf);
  // Like core-api: holders of the teacher role who are not blocked, searched and paged.
  routes.get("/api/v1/admin/teachers", (call) => {
    const q = call.query.get("q")?.toLowerCase();
    const limit = Number(call.query.get("limit") ?? 20);
    const from = Number(call.query.get("cursor") ?? 0);
    const teachers = admins(call)
      .users.filter(
        (item) =>
          item.status !== "blocked" &&
          item.identity?.roles.includes("teacher") &&
          (!q || `${item.displayName} ${item.email}`.toLowerCase().includes(q)),
      )
      .map(({ id, displayName, email, status }) => ({ id, displayName, email, status }));
    const next = from + limit;
    return {
      items: teachers.slice(from, next),
      nextCursor: next < teachers.length ? String(next) : null,
    };
  });
  routes.post("/api/v1/admin/users/{id}/block", (call) => {
    const { reason } = call.body as Schemas["Reason"];
    Object.assign(userOf(call), { status: "blocked", blockedAt: AT, blockedReason: reason });
  });
  routes.post("/api/v1/admin/users/{id}/unblock", (call) => {
    Object.assign(userOf(call), { status: "active", blockedAt: null, blockedReason: null });
  });
  for (const path of [
    "/api/v1/admin/users/{id}/invite",
    "/api/v1/admin/users/{id}/reset-password",
  ] as const) {
    routes.post(path, (call) => void userOf(call));
  }
  routes.put("/api/v1/admin/users/{id}/roles", (call) => {
    const { identity } = userOf(call);
    if (identity) identity.roles = (call.body as Schemas["SetRoles"]).roles;
  });
  routes.delete("/api/v1/admin/users/{id}/sessions", (call) => {
    const { identity } = userOf(call);
    if (identity) identity.sessions = [];
  });
  routes.post("/api/v1/admin/users/{id}/lessons/{lesson_id}/complete", (call) => void userOf(call));

  // Courses
  routes.get("/api/v1/admin/courses", (call) => {
    const status = call.query.get("status");
    return page(admins(call).courses.filter((item) => !status || item.status === status));
  });
  routes.post("/api/v1/admin/courses", (call) => {
    const state = admins(call);
    const body = call.body as Schemas["CourseDraft"];
    const created = course(
      state.next++ - 0x7100,
      "yangi",
      body.code,
      body.title,
      body.level,
      "draft",
    );
    state.courses.unshift({ ...created, plan: body.plan ?? "free" });
    return created;
  });
  routes.get("/api/v1/admin/courses/{id}", courseOf);
  routes.patch("/api/v1/admin/courses/{id}", (call) => {
    const found = courseOf(call);
    const patch = call.body as Schemas["CoursePatch"];
    if (patch.status === "published" && !found.modules.some((item) => item.lessons.length)) {
      throw new Fail(422, "validation", "a course without lessons cannot be published");
    }
    return Object.assign(found, patch);
  });
  routes.put("/api/v1/admin/courses/{id}/outline", (call) => {
    const found = courseOf(call);
    const lessons = found.modules.flatMap((item) => item.lessons);
    found.modules = (call.body as Schemas["CourseOrder"]).modules.map((order) => ({
      ...find(found.modules, order.id, (item) => item.id),
      lessons: order.lessons.map((wanted) => find(lessons, wanted, (item) => item.id)),
    }));
    return found;
  });
  routes.post("/api/v1/admin/courses/{id}/modules", (call) => {
    const created: Schemas["AdminModule"] = {
      id: id(admins(call).next++),
      title: (call.body as Schemas["ModuleTitle"]).title,
      lessons: [],
    };
    courseOf(call).modules.push(created);
    return created;
  });
  const moduleOf = (call: Call) =>
    find(
      admins(call).courses.flatMap((item) => item.modules),
      call.params.id,
      (item) => item.id,
    );
  routes.patch("/api/v1/admin/modules/{id}", (call) => {
    Object.assign(moduleOf(call), call.body);
  });
  routes.delete("/api/v1/admin/modules/{id}", (call) => {
    const gone = moduleOf(call);
    for (const item of admins(call).courses) {
      item.modules = item.modules.filter((candidate) => candidate !== gone);
    }
  });

  // Lessons
  const lessonOf = (call: Call, wanted = call.params.id): Schemas["AdminLessonDetail"] => {
    const state = admins(call);
    for (const { id: courseId, modules } of state.courses) {
      for (const { id: moduleId, lessons } of modules) {
        const found = lessons.find((item) => item.id === wanted);
        const content = state.contents.get(found?.id ?? "");
        if (!found || !content) continue;
        const { slug, title, shortTitle } = found;
        return { id: found.id, slug, title, shortTitle, courseId, moduleId, content };
      }
    }
    throw notFound();
  };
  routes.post("/api/v1/admin/modules/{id}/lessons", (call) => {
    const state = admins(call);
    const { title, content } = call.body as Schemas["NewLesson"];
    const created = lesson(state.next++ - 0x7200, content.kind, "yangi-dars", title);
    moduleOf(call).lessons.push(created);
    state.contents.set(created.id, content);
    return lessonOf(call, created.id);
  });
  routes.get("/api/v1/admin/lessons/{id}", (call) => lessonOf(call));
  routes.patch("/api/v1/admin/lessons/{id}", (call) => {
    const state = admins(call);
    const { content, ...names } = call.body as Schemas["UpdateLesson"];
    const known = lessonOf(call);
    const all = state.courses.flatMap((item) => item.modules).flatMap((item) => item.lessons);
    Object.assign(
      find(all, known.id, (item) => item.id),
      names,
    );
    if (content) state.contents.set(known.id, content);
    return lessonOf(call);
  });
  routes.delete("/api/v1/admin/lessons/{id}", (call) => {
    const gone = lessonOf(call);
    for (const item of admins(call).courses.flatMap((candidate) => candidate.modules)) {
      item.lessons = item.lessons.filter((candidate) => candidate.id !== gone.id);
    }
  });

  // Exams
  routes.get("/api/v1/admin/exams", (call) => {
    const state = admins(call);
    return state.exams.map((exam) => ({
      id: exam.id,
      title: exam.title,
      status: exam.status,
      courseId: exam.courseId,
      courseCode: state.courses.find((item) => item.id === exam.courseId)?.code,
      passMark: exam.settings.passMark,
      questions: exam.questions.length,
    }));
  });
  routes.post("/api/v1/admin/exams", (call) => {
    const state = admins(call);
    const { courseId, title, ...settings } = call.body as Schemas["ExamDraft"];
    if (state.exams.some((exam) => exam.courseId === courseId)) {
      throw new Fail(409, "conflict", "the course already has an exam");
    }
    const created: Schemas["AdminExamDetail"] = {
      id: id(state.next++),
      courseId,
      title,
      status: "draft",
      settings,
      questions: [],
    };
    state.exams.push(created);
    return created;
  });
  routes.get("/api/v1/admin/exams/{id}", examOf);
  routes.patch("/api/v1/admin/exams/{id}", (call) => {
    const { title, status, ...settings } = call.body as Schemas["ExamPatch"];
    const exam = examOf(call);
    if (title) exam.title = title;
    if (status) exam.status = status;
    Object.assign(exam.settings, settings);
    return exam;
  });
  routes.post("/api/v1/admin/exams/{id}/questions", (call) => {
    const created = { id: id(admins(call).next++), ...(call.body as Schemas["QuestionDraft"]) };
    examOf(call).questions.push(created);
    return created;
  });
  const questionOf = (call: Call) =>
    find(examOf(call).questions, call.params.qid, (item) => item.id);
  routes.put("/api/v1/admin/exams/{id}/questions/{qid}", (call) =>
    Object.assign(questionOf(call), call.body),
  );
  routes.delete("/api/v1/admin/exams/{id}/questions/{qid}", (call) => {
    const exam = examOf(call);
    const gone = questionOf(call);
    exam.questions = exam.questions.filter((item) => item !== gone);
  });
  routes.put("/api/v1/admin/exams/{id}/question-order", (call) => {
    const exam = examOf(call);
    exam.questions = (call.body as Schemas["QuestionOrder"]).questionIds.map((wanted) =>
      find(exam.questions, wanted, (item) => item.id),
    );
    return exam;
  });

  // Articles
  const articleOf = (call: Call) =>
    find(admins(call).articles, call.params.id, (item) => item.article.id);
  routes.get("/api/v1/admin/articles", (call) => admins(call).articles.map((item) => item.article));
  routes.post("/api/v1/admin/articles", (call) => {
    const state = admins(call);
    const { blocks = [], excerpt = "", ...draft } = call.body as Schemas["ArticleDraft"];
    const created = article(state.next++ - 0x7600, "yangi", draft.title, draft.tag, "draft", null);
    created.article.authorName = draft.authorName;
    state.articles.unshift(Object.assign(created, { blocks, excerpt }));
    return created;
  });
  routes.get("/api/v1/admin/articles/{id}", articleOf);
  routes.patch("/api/v1/admin/articles/{id}", (call) => {
    const { blocks, excerpt, ...fields } = call.body as Schemas["ArticlePatch"];
    const found = articleOf(call);
    if (blocks) found.blocks = blocks;
    if (typeof excerpt === "string") found.excerpt = excerpt;
    Object.assign(found.article, fields);
    if (fields.status === "published") found.article.publishedAt = AT;
    return found;
  });

  // Payments
  const paymentOf = (call: Call): Schemas["AdminPaymentDetail"] => {
    const state = admins(call);
    const found = find(state.payments, call.params.id, (item) => item.id);
    const paid = found.status === "paid" || found.status === "refunded";
    return {
      payment: found,
      refundable: found.status === "paid",
      paidAt: paid ? AT : null,
      refundedAt: found.status === "refunded" ? AT : null,
      userEmail: "namuna1@example.test",
      transactions: paid
        ? [
            {
              id: id(0x7510),
              providerTxnId: "[TRANZAKSIYA]",
              state: found.status === "paid" ? "performed" : "refunded",
              createdAt: AT,
              performedAt: AT,
            },
          ]
        : [],
      refunds: state.refunds.get(found.id) ?? [],
    };
  };
  routes.get("/api/v1/admin/payments", (call) => {
    const status = call.query.get("status");
    return page(admins(call).payments.filter((item) => !status || item.status === status));
  });
  routes.get("/api/v1/admin/payments/stats", (call) => {
    const count = (status: string) =>
      admins(call).payments.filter((item) => item.status === status).length;
    return {
      activeSubscriptions: 3,
      cancelled: count("cancelled"),
      refunded: count("refunded"),
      revenueTiyin: 300_00,
      revenueTiyin30d: 300_00,
    };
  });
  routes.get("/api/v1/admin/payments/{id}", paymentOf);
  // The reason "Sinov: rad etish" plays a provider that refuses: core-api keeps the attempt as
  // failed, with our key for the provider's answer (D-217), and answers in the reader's language.
  const REFUSED = "Sinov: rad etish";
  const refusedDetail: Record<Locale, string> = {
    uz: "Provayder qaytarishni rad etdi: provayderdagi hisobda mablagʻ yetarli emas.",
    ru: "Провайдер отклонил возврат: на счёте у провайдера недостаточно средств.",
    en: "The provider refused the refund: the balance at the provider is too low.",
  };
  routes.post("/api/v1/admin/payments/{id}/refund", (call) => {
    const { payment: found, refundable } = paymentOf(call);
    if (!refundable) throw new Fail(409, "conflict", "the payment cannot be refunded");
    const { reason } = call.body as Schemas["Reason"];
    const refunds = admins(call).refunds;
    const before = refunds.get(found.id) ?? [];
    const refused = reason === REFUSED;
    const attempt: Schemas["PaymentRefund"] = {
      id: id(0x7520 + before.length),
      reason,
      requestedBy: id(1),
      status: refused ? "failed" : "done",
      createdAt: AT,
      finishedAt: AT,
      failure: refused ? "insufficient-funds" : null,
    };
    refunds.set(found.id, [attempt, ...before]);
    if (refused) throw new Fail(409, "conflict", refusedDetail[call.locale]);
    found.status = "refunded";
    return paymentOf(call);
  });

  // Exports: ready at the second look, as if the worker had needed a moment.
  routes.get("/api/v1/admin/exports", (call) => {
    const state = admins(call);
    const shown = state.exports.map((item) => ({ ...item }));
    for (const item of state.exports) {
      Object.assign(item, { status: "done", rows: state.users.length, finishedAt: AT });
    }
    return shown;
  });
  routes.post("/api/v1/admin/exports", (call) => {
    const state = admins(call);
    const created: Schemas["Export"] = {
      id: id(state.next++),
      spec: call.body as Schemas["ExportSpec"],
      status: "queued",
      createdAt: AT,
      expiresAt: "2026-12-02T09:00:00Z",
    };
    state.exports.unshift(created);
    return created;
  });
  routes.get("/api/v1/admin/exports/{id}/file", (call) => {
    const found = find(admins(call).exports, call.params.id, (item) => item.id);
    return `id,email\r\n${found.id},namuna1@example.test\r\n`;
  });

  // Settings
  routes.get("/api/v1/admin/settings", (call) => {
    admins(call);
    return {
      name: "KubeSec.uz",
      supportEmail: "yordam@example.test",
      integrations: [
        { key: "payme", enabled: true },
        { key: "click", enabled: true },
        { key: "smtp", enabled: false },
      ],
      security: [
        { key: "auditLog", enabled: true },
        { key: "ipAllowlist", enabled: false },
        { key: "inviteOnly", enabled: !call.user?.startsWith("admin-open") },
      ],
    };
  });
  routes.get("/api/v1/admin/audit", (call) => {
    admins(call);
    return page([
      {
        id: id(0x7801),
        actorId: id(1),
        action: "course.update",
        target: `course:${id(0x7102)}`,
        outcome: "done",
        details: {},
        at: AT,
      },
    ]);
  });

  // Translations (step 19 contract, "Counters").
  routes.get("/api/v1/admin/translations/summary", (call) => {
    const courses = admins(call).courses.length;
    const counts = (reviewed: number, draft: number, total: number) => ({
      missing: total - reviewed - draft,
      draft,
      reviewed,
    });
    return {
      items: [
        {
          kind: "course",
          total: courses,
          locales: { ru: counts(1, 1, courses), en: counts(0, 0, courses) },
        },
        { kind: "module", total: 12, locales: { ru: counts(12, 0, 12), en: counts(3, 2, 12) } },
        {
          kind: "lesson",
          total: 1480,
          locales: { ru: counts(0, 0, 1480), en: counts(0, 0, 1480) },
        },
        { kind: "labTemplate", total: 50, locales: { ru: counts(0, 5, 50), en: counts(0, 0, 50) } },
      ],
    };
  });
}
