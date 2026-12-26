import type { Schemas } from "@kubesec/api-client";
import { courses as catalogueCourses } from "./catalog.ts";
import { COURSE, COURSE_TITLE, lessons } from "./course.ts";
import { catalogueTemplates } from "./labs.ts";
import { Fail, id, notFound, page, perUser, signedIn, type Call, type router } from "./http.ts";

/**
 * Classrooms (Classrooms/Classroom/TeacherClassroom boards). Every signed-in learner has their
 * own copy: a class they study in ("Kiberxavfsizlik asoslari"), a class they teach
 * ("Kubernetes xavfsizligi"), and the class that the code JOIN2345 opens.
 */

export const CLASS_STUDENT = id(0xa001);
export const CLASS_TEACHER = id(0xa002);
export const CLASS_NEW = id(0xa003);
export const CLASS_CO = id(0xa004);
/**
 * A class of another teacher, where the caller is nobody: like core-api, every route of it
 * answers 404 (it is in no list below, so `byId` does not find it).
 */
export const CLASS_OTHER = id(0xa0ff);
/** The caller's own id (`GET /me`): the author of what they post. */
const MY_ID = id(0x400);
export const JOIN_CODE = "JOIN2345";
const ME = "Aziza Namuna";
const OWNER = { id: id(0xa100), name: "Sardor Karimov" };
const NOW = () => new Date().toISOString();
const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY).toISOString();

type Task = Schemas["Assignment"] & { done: Set<string> };

const detail = (
  classId: string,
  name: string,
  role: Schemas["MemberRole"],
  extra: Partial<Schemas["ClassDetail"]> = {},
): Schemas["ClassDetail"] => ({
  id: classId,
  name,
  subject: "Kiberxavfsizlik",
  group: "KS-24",
  description: null,
  owner: role === "teacher" ? { id: id(0x400), name: ME } : OWNER,
  coTeachers: [],
  students: 5,
  role,
  createdAt: "2026-11-01T09:00:00Z",
  archivedAt: null,
  joinCode:
    role === "teacher"
      ? { code: "KUBE2345", inviteUrl: "http://localhost:3100/join/KUBE2345", expiresAt: null }
      : null,
  myProgressPercent: role === "student" ? 40 : null,
  averageProgressPercent: role === "teacher" ? 62 : null,
  ...extra,
});

const target = (
  kind: "course" | "lesson",
  title: string,
  lessonKind: string | null,
  lessonSlug: string | null = null,
): Schemas["AssignmentTarget"] => ({
  id: id(0xa200 + title.length),
  kind,
  title,
  lessonKind,
  courseId: id(0x102),
  courseTitle: COURSE_TITLE,
  courseSlug: COURSE,
  lessonSlug: kind === "lesson" ? lessonSlug : null,
});

const task = (
  n: number,
  t: Schemas["AssignmentTarget"],
  due: number | null,
  status: Schemas["AssignmentStatus"] | null,
): Task => ({
  id: id(0xa300 + n),
  classId: CLASS_STUDENT,
  target: t,
  dueAt: due === null ? null : inDays(due),
  allowLate: true,
  createdAt: "2026-12-01T09:00:00Z",
  myStatus: status,
  completedCount: 3,
  completedAt: status === "done" ? "2026-12-05T09:00:00Z" : null,
  done: new Set(),
});

const stateOf = perUser(() => ({
  joined: false,
  created: [] as Schemas["ClassDetail"][],
  archived: false,
  code: "KUBE2345",
  announcements: [
    {
      id: id(0xa400),
      classId: CLASS_STUDENT,
      author: OWNER,
      body: "Bu haftada tarmoq xavfsizligi mavzusini boshlaymiz.",
      createdAt: "2026-12-10T08:00:00Z",
    },
    // The class the caller teaches: one announcement of their own, one of a colleague.
    {
      id: id(0xa401),
      classId: CLASS_TEACHER,
      author: { id: MY_ID, name: ME },
      body: "Juma kuni amaliy mashgʻulot boʻladi.",
      createdAt: "2026-12-11T08:00:00Z",
    },
    {
      id: id(0xa402),
      classId: CLASS_TEACHER,
      author: OWNER,
      body: "Kelasi hafta dars jadvali oʻzgaradi.",
      createdAt: "2026-12-09T08:00:00Z",
    },
  ] as Schemas["Announcement"][],
  tasks: [
    task(1, target("lesson", "nmap bilan tarmoqni tahlil qilish", "lab", "nmap-lab"), 3, "pending"),
    task(2, target("lesson", "OWASP Top 10: A01–A03", "video", "owasp-top-10"), 6, "pending"),
    task(3, target("course", COURSE_TITLE, null), 12, "done"),
  ],
  members: [
    {
      userId: id(0xa101),
      name: ME,
      role: "teacher",
      owner: true,
      joinedAt: "2026-11-01T09:00:00Z",
    },
    ...[
      "Bobur Aliyev",
      "Dilnoza Rustamova",
      "Eldor Qodirov",
      "Feruza Tursunova",
      "Gulnora Ismoilova",
    ].map((name, i): Schemas["ClassMember"] => ({
      userId: id(0xa110 + i),
      name,
      role: "student",
      owner: false,
      joinedAt: "2026-11-02T09:00:00Z",
    })),
  ] as Schemas["ClassMember"][],
}));

const card = (d: Schemas["ClassDetail"], next: Task | undefined): Schemas["ClassCard"] => ({
  id: d.id,
  name: d.name,
  subject: d.subject,
  group: d.group,
  owner: d.owner,
  role: d.role,
  students: d.students,
  archivedAt: d.archivedAt,
  progressPercent: d.myProgressPercent ?? d.averageProgressPercent ?? 0,
  nextDeadline:
    next && next.dueAt
      ? {
          assignmentId: next.id,
          dueAt: next.dueAt,
          kind: next.target.kind,
          lessonKind: next.target.lessonKind,
          title: next.target.title ?? "",
        }
      : null,
});

export function classroom(routes: ReturnType<typeof router>) {
  const { get, post, put, patch, delete: remove } = routes;
  const mine = (call: Call) => stateOf(signedIn(call));

  const all = (call: Call): Schemas["ClassDetail"][] => {
    const state = mine(call);
    return [
      detail(CLASS_STUDENT, "Kiberxavfsizlik asoslari", "student"),
      detail(CLASS_TEACHER, "Kubernetes xavfsizligi", "teacher", {
        archivedAt: state.archived ? NOW() : null,
        joinCode: {
          code: state.code,
          inviteUrl: `http://localhost:3100/join/${state.code}`,
          expiresAt: null,
        },
        students: state.members.length - 1,
      }),
      ...(state.joined ? [detail(CLASS_NEW, "Linux va tarmoq xavfsizligi", "student")] : []),
      ...state.created,
    ];
  };
  const byId = (call: Call) => {
    // A class the caller only co-teaches: someone else owns it.
    if (call.params.id === CLASS_CO)
      return detail(CLASS_CO, "Tarmoq xavfsizligi", "teacher", { owner: OWNER });
    const found = all(call).find(({ id: classId }) => classId === call.params.id);
    if (!found) throw notFound();
    return found;
  };

  // Like core-api: the caller's own classes; every class only for administrators.
  get("/api/v1/me/classes", (call) => {
    const archived = call.query.get("archived") === "true";
    const next = mine(call).tasks.find(({ myStatus }) => myStatus === "pending");
    return all(call)
      .filter((d) => Boolean(d.archivedAt) === archived)
      .map((d) => card(d, d.role === "student" ? next : undefined));
  });
  get("/api/v1/classes", (call) => {
    if (!signedIn(call).startsWith("admin")) throw new Fail(403, "forbidden");
    return all(call)
      .filter((d) => Boolean(d.archivedAt) === (call.query.get("archived") === "true"))
      .map((d) => card(d, undefined));
  });
  post("/api/v1/classes", (call) => {
    const body = call.body as Schemas["ClassDraft"];
    if (!body.name) throw new Fail(422, "validation");
    const created = detail(id(0xa500 + mine(call).created.length), body.name, "teacher", {
      subject: body.subject,
      group: body.group,
      students: 0,
    });
    mine(call).created.push(created);
    return created;
  });
  post("/api/v1/classes/join", (call) => {
    const { code } = call.body as Schemas["JoinRequest"];
    if (code !== JOIN_CODE) throw notFound();
    mine(call).joined = true;
    return detail(CLASS_NEW, "Linux va tarmoq xavfsizligi", "student");
  });
  get("/api/v1/classes/join/{code}", (call) => {
    signedIn(call);
    if (call.params.code !== JOIN_CODE) throw notFound();
    return {
      id: CLASS_NEW,
      name: "Linux va tarmoq xavfsizligi",
      ownerName: OWNER.name,
      students: 18,
      member: mine(call).joined,
    };
  });
  get("/api/v1/classes/{id}", (call) => byId(call));
  patch("/api/v1/classes/{id}", (call) => ({ ...byId(call), ...(call.body as object) }));
  post("/api/v1/classes/{id}/archive", (call) => {
    byId(call);
    mine(call).archived = true;
    return { ...byId(call), archivedAt: NOW() };
  });
  post("/api/v1/classes/{id}/restore", (call) => {
    byId(call);
    mine(call).archived = false;
    return byId(call);
  });
  post("/api/v1/classes/{id}/leave", (call) => {
    byId(call);
    mine(call).joined = false;
  });
  post("/api/v1/classes/{id}/code", (call) => {
    byId(call);
    const state = mine(call);
    state.code = `NEW${Math.floor(Math.random() * 90000 + 10000)}`.slice(0, 8);
    return {
      code: state.code,
      inviteUrl: `http://localhost:3100/join/${state.code}`,
      expiresAt: null,
    };
  });

  post("/api/v1/classes/{id}/announcements", (call) => {
    byId(call);
    const { body } = call.body as Schemas["AnnouncementDraft"];
    const created: Schemas["Announcement"] = {
      id: id(0xa410 + mine(call).announcements.length),
      classId: call.params.id!,
      author: { id: MY_ID, name: ME },
      body,
      createdAt: NOW(),
    };
    mine(call).announcements.unshift(created);
    return created;
  });
  // The author only (backend D-258): a colleague's announcement is 403 for the other teachers.
  const ownAnnouncement = (call: Call) => {
    byId(call);
    const found = mine(call).announcements.find(
      (one) => one.id === call.params.announcement_id && one.classId === call.params.id,
    );
    if (!found) throw notFound();
    if (found.author.id !== MY_ID) throw new Fail(403, "forbidden");
    return found;
  };
  patch("/api/v1/classes/{id}/announcements/{announcement_id}", (call) => {
    const found = ownAnnouncement(call);
    const { body } = call.body as Schemas["AnnouncementDraft"];
    if (!body.trim()) throw new Fail(422, "validation");
    Object.assign(found, { body, editedAt: NOW() });
    return found;
  });
  remove("/api/v1/classes/{id}/announcements/{announcement_id}", (call) => {
    const found = ownAnnouncement(call);
    const state = mine(call);
    state.announcements = state.announcements.filter((one) => one !== found);
  });

  const strip = ({ done: _done, ...rest }: Task): Schemas["Assignment"] => rest;
  get("/api/v1/classes/{id}/assignments", (call) => {
    byId(call);
    return mine(call).tasks.map(strip);
  });
  post("/api/v1/classes/{id}/assignments", (call) => {
    byId(call);
    const draft = call.body as Schemas["AssignmentDraft"];
    const lesson = lessons.find(({ id: lessonId }) => lessonId === draft.targetId);
    const lab = catalogueTemplates.find((template) => template.id === draft.targetId);
    // As core-api (D-256): a lab is named by a published template, a quiz by a quiz lesson.
    const unknown =
      (draft.kind === "lab" && !lab) || (draft.kind === "quiz" && lesson?.kind !== "quiz");
    if (unknown) {
      const fail = new Fail(422, "validation");
      fail.problem.errors = [{ field: "targetId", code: "unknown", message: "unknown target" }];
      throw fail;
    }
    // A whole course of the catalogue: the progress view then has two courses to choose from.
    const named =
      draft.kind === "course"
        ? catalogueCourses.find((course) => course.id === draft.targetId)
        : undefined;
    const created = task(
      mine(call).tasks.length + 1,
      draft.kind === "course"
        ? {
            ...target("course", named?.title ?? COURSE_TITLE, null),
            courseId: named?.id ?? id(0x102),
            courseTitle: named?.title ?? COURSE_TITLE,
            courseSlug: named?.slug ?? COURSE,
          }
        : draft.kind === "lab"
          ? {
              id: draft.targetId,
              kind: "lab",
              title: lab?.title ?? null,
              lessonKind: null,
              courseId: null,
              courseTitle: null,
              courseSlug: null,
              lessonSlug: null,
            }
          : {
              ...target(
                "lesson",
                lesson?.title ?? "Dars",
                lesson?.kind ?? null,
                lesson?.slug ?? null,
              ),
              kind: draft.kind,
            },
      null,
      "pending",
    );
    created.classId = call.params.id!;
    created.dueAt = draft.dueAt ?? null;
    created.allowLate = draft.allowLate ?? false;
    mine(call).tasks.push(created);
    return strip(created);
  });
  patch("/api/v1/classes/{id}/assignments/{assignment_id}", (call) => {
    const found = mine(call).tasks.find(({ id: a }) => a === call.params.assignment_id);
    if (!found) throw notFound();
    return strip(found);
  });
  remove("/api/v1/classes/{id}/assignments/{assignment_id}", (call) => {
    const state = mine(call);
    state.tasks = state.tasks.filter(({ id: a }) => a !== call.params.assignment_id);
  });

  get("/api/v1/classes/{id}/feed", (call) => {
    byId(call);
    const state = mine(call);
    return page([
      ...state.announcements
        .filter((announcement) => announcement.classId === call.params.id)
        .map((announcement): Schemas["FeedItem"] => ({
          id: announcement.id,
          kind: "announcement",
          createdAt: announcement.createdAt,
          announcement,
        })),
      ...state.tasks.map((assignment): Schemas["FeedItem"] => ({
        id: id(0xa600 + Number(assignment.id.slice(-2))),
        kind: "assignment",
        createdAt: assignment.createdAt,
        assignment: strip(assignment),
      })),
    ]);
  });

  const book = (call: Call): Schemas["Gradebook"] => {
    byId(call);
    const state = mine(call);
    const students = state.members.filter(({ role }) => role === "student");
    const columns = state.tasks.map(({ id: assignmentId, target: t, dueAt }) => ({
      assignmentId,
      dueAt,
      target: t,
    }));
    const statuses: Schemas["AssignmentStatus"][] = ["done", "late", "pending", "overdue", "done"];
    const rows = students.map((member, i) => ({
      userId: member.userId,
      name: member.name,
      progressPercent: 100 - i * 18,
      cells: columns.map(({ assignmentId }, j) => ({
        assignmentId,
        status: statuses[(i + j) % statuses.length]!,
        completedAt: null,
      })),
    }));
    return {
      columns,
      rows,
      summary: {
        students: students.length,
        averagePercent: 64,
        completed: 9,
        expected: students.length * columns.length,
      },
    };
  };
  get("/api/v1/classes/{id}/gradebook", book);
  get("/api/v1/classes/{id}/gradebook.csv", (call) => {
    const { columns, rows } = book(call);
    const head = ["Talaba", ...columns.map(({ target: t }) => t.title ?? ""), "Progress"];
    return [
      head,
      ...rows.map((r) => [r.name ?? "", ...r.cells.map((c) => c.status), `${r.progressPercent}%`]),
    ]
      .map((line) => line.join(","))
      .join("\n");
  });

  // Step 21 (backend D-256): the class's teachers only. A student of the class gets 403.
  const teachersOnly = (call: Call) => {
    if (byId(call).role === "student") throw new Fail(403, "forbidden");
    return mine(call);
  };
  get("/api/v1/classes/{id}/progress", (call) => {
    const state = teachersOnly(call);
    const students = state.members.filter(({ role }) => role === "student").length;
    const courseId = call.query.get("courseId");
    const assignedLabs = state.tasks.filter(({ target: t }) => t.kind === "lab");
    return {
      students,
      // The courses the assignments name; `courseId` narrows the answer to one of them.
      courses: [
        ...new Map(
          state.tasks.flatMap(({ target: t }) =>
            t.courseId && t.courseTitle && t.courseSlug
              ? [
                  [
                    t.courseId,
                    { id: t.courseId, title: t.courseTitle, slug: t.courseSlug },
                  ] as const,
                ]
              : [],
          ),
        ).values(),
      ]
        .filter((course) => !courseId || course.id === courseId)
        .map((course) => ({
          courseId: course.id,
          slug: course.slug,
          title: course.title,
          // The fixture knows the lessons of one course; another gets its first two.
          lessons: lessons.slice(0, course.id === id(0x102) ? 6 : 2).map((lesson, i) => ({
            lessonId: lesson.id,
            slug: lesson.slug,
            title: lesson.title,
            kind: lesson.kind,
            done: Math.max(0, students - i),
            started: Math.min(i, students),
            averageScorePercent: null,
          })),
        })),
      // Left out when one course is asked for.
      labs: courseId
        ? []
        : assignedLabs.map(({ target: t }) => ({
            templateId: t.id,
            title: t.title,
            done: 1,
            started: 2,
          })),
    };
  });
  get("/api/v1/classes/{id}/students/{user_id}/progress", (call) => {
    const state = teachersOnly(call);
    const student = state.members.find(
      ({ userId, role }) => userId === call.params.user_id && role === "student",
    );
    // Not a student of this class.
    if (!student) throw notFound();
    const statuses: Schemas["AssignmentStatus"][] = ["done", "late", "pending", "overdue"];
    return {
      student: { id: student.userId, name: student.name },
      joinedAt: student.joinedAt,
      lastActivityAt: "2026-12-12T10:00:00Z",
      progressPercent: 67,
      assignments: state.tasks.map((assignment, i) => ({
        assignmentId: assignment.id,
        status: statuses[i % statuses.length]!,
        completedAt: i % statuses.length < 2 ? "2026-12-05T09:00:00Z" : null,
      })),
      courses: [
        {
          courseId: id(0x102),
          slug: COURSE,
          title: COURSE_TITLE,
          lessons: lessons.slice(0, 5).map((lesson, i) => ({
            lessonId: lesson.id,
            slug: lesson.slug,
            title: lesson.title,
            kind: lesson.kind,
            done: i < 2,
            completedAt: i < 2 ? "2026-12-05T09:00:00Z" : null,
            lastActivityAt: i < 3 ? "2026-12-06T09:00:00Z" : null,
            scorePercent: null,
          })),
        },
      ],
      labs: state.tasks
        .filter(({ target: t }) => t.kind === "lab")
        .map(({ target: t }) => ({
          templateId: t.id,
          title: t.title,
          done: false,
          passedAt: null,
          lastActivityAt: null,
        })),
    };
  });
  get("/api/v1/classes/{id}/members", (call) => {
    byId(call);
    return mine(call).members;
  });
  remove("/api/v1/classes/{id}/members/{user_id}", (call) => {
    const state = mine(call);
    state.members = state.members.filter(({ userId }) => userId !== call.params.user_id);
  });
  put("/api/v1/classes/{id}/members/{user_id}/role", (call) => {
    const found = mine(call).members.find(({ userId }) => userId === call.params.user_id);
    if (!found) throw notFound();
    found.role = (call.body as Schemas["RoleChange"]).role;
    return found;
  });
}
