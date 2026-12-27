import type { Schemas } from "@kubesec/api-client";
import { CLASS_STUDENT, CLASS_TEACHER } from "./classroom.ts";
import { Fail, id, notFound, perUser, type Call, type router } from "./http.ts";

/**
 * Live lessons (LiveSchedule, LiveLesson, LiveStudio, LiveStates, AdminLive). Times are relative
 * to the moment a learner's copy is made, so the schedule always has "today" and "tomorrow".
 * Signed-out visitors share one copy ("anon").
 */

export const LESSON = {
  onAir: id(0xb001),
  soon: id(0xb002),
  tomorrow: id(0xb003),
  waiting: id(0xb004),
  ended: id(0xb005),
  recording: id(0xb006),
  classOnly: id(0xb007),
  mineYoutube: id(0xb008),
  mineBbb: id(0xb009),
  later: id(0xb00a),
  hidden: id(0xb00b),
} as const;

const MIN = 60 * 1000;
const at = (minutes: number) => new Date(Date.now() + minutes * MIN).toISOString();
export const RECORDING_URL = "https://www.youtube.com/watch?v=abcDEF12345";
const TEACHER = "Sardor Karimov";

type Lesson = Schemas["LiveLesson"];

const lesson = (key: keyof typeof LESSON, title: string, extra: Partial<Lesson>): Lesson => ({
  id: LESSON[key],
  title,
  description: null,
  access: "public",
  chat: true,
  moderateQuestions: true,
  record: true,
  provider: "youtube",
  durationMin: 90,
  mine: false,
  teacherName: TEACHER,
  classId: null,
  className: null,
  courseId: null,
  startsAt: at(120),
  startedAt: null,
  endedAt: null,
  recordingUrl: null,
  state: "scheduled",
  viewers: null,
  recordingExpected: true,
  videoAfterLesson: null,
  viewer: { canWatch: true, canModerate: false, reminder: false, denial: null },
  ...extra,
});

const make = (user: string | null): Lesson[] => [
  lesson("onAir", "Tarmoq hujumlari va himoyasi", {
    state: "live",
    startsAt: at(-20),
    startedAt: at(-19),
    viewers: 42,
    classId: CLASS_STUDENT,
    className: "Kiberxavfsizlik asoslari",
    description: "Port skanerlash, MITM, DoS — qanday aniqlash va himoyalanish",
  }),
  lesson("soon", "Konteyner image xavfsizligi: Trivy bilan skanerlash", {
    startsAt: at(180),
    className: "Kubernetes xavfsizligi",
  }),
  lesson("tomorrow", "Parollar, autentifikatsiya va MFA", {
    startsAt: at(26 * 60),
    provider: "bbb",
    className: "Kiberxavfsizlik asoslari",
  }),
  lesson("later", "NetworkPolicy bilan podlar trafigini cheklash", { startsAt: at(5 * 24 * 60) }),
  lesson("waiting", "Linux: foydalanuvchilar, sudo va fayl huquqlari", { startsAt: at(-5) }),
  lesson("ended", "SQL injection: qanday ishlaydi", {
    state: "ended",
    startsAt: at(-120),
    startedAt: at(-119),
    endedAt: at(-30),
  }),
  lesson("recording", "RBAC: rollar va ruxsatlar", {
    state: "recording_ready",
    startsAt: at(-3 * 24 * 60),
    startedAt: at(-3 * 24 * 60),
    endedAt: at(-3 * 24 * 60 + 90),
    recordingUrl: RECORDING_URL,
  }),
  lesson("hidden", "Ingress va TLS: HTTPS sozlash", {
    state: "ended",
    startsAt: at(-2 * 24 * 60),
    startedAt: at(-2 * 24 * 60),
    endedAt: at(-2 * 24 * 60 + 90),
  }),
  lesson("classOnly", "Faqat sinf a'zolari uchun dars", {
    access: "class",
    classId: id(0xa900),
    className: "Boshqa sinf",
    startsAt: at(60),
    viewer: {
      canWatch: false,
      canModerate: false,
      reminder: false,
      denial: user ? "class_only" : "sign_in",
    },
  }),
  lesson("mineYoutube", "Efir studiyasi sinovi (YouTube)", {
    mine: true,
    startsAt: at(20),
    classId: CLASS_TEACHER,
    className: "Kubernetes xavfsizligi",
    access: "class",
    viewer: { canWatch: true, canModerate: true, reminder: false, denial: null },
  }),
  lesson("mineBbb", "Sinf darsi (BigBlueButton)", {
    mine: true,
    provider: "bbb",
    startsAt: at(3 * 60),
    viewer: { canWatch: true, canModerate: true, reminder: false, denial: null },
  }),
];

type After = Schemas["VideoAfterLesson"];
/** A lesson's YouTube video: made by the first key, the studio or the start of a lesson. */
type Video = {
  privacy: Schemas["VideoPrivacy"] | null;
  choice: After | null;
  change: Schemas["LiveVideoChange"] | null;
};

const change = (target: After, extra: Partial<Schemas["LiveVideoChange"]> = {}) => ({
  target,
  state: "done" as const,
  attempts: 1,
  problem: null,
  detail: null,
  nextAttemptAt: null,
  removed: false,
  updatedAt: at(0),
  ...extra,
});

/**
 * The setting is private. Lessons whose recording other tests watch chose `unlisted`; YouTube
 * refused to hide the video of `hidden`, which an administrator sees.
 */
const makeVideos = (): [string, Video][] => [
  [LESSON.onAir, { privacy: "unlisted", choice: "unlisted", change: null }],
  [LESSON.ended, { privacy: "unlisted", choice: "unlisted", change: change("unlisted") }],
  [LESSON.recording, { privacy: "unlisted", choice: "unlisted", change: change("unlisted") }],
  [
    LESSON.hidden,
    {
      privacy: "unlisted",
      choice: null,
      change: change("private", {
        state: "failed",
        attempts: 10,
        problem: "refused",
        detail: "YouTube refused /liveBroadcasts (403): quotaExceeded",
      }),
    },
  ],
  [LESSON.mineYoutube, { privacy: "unlisted", choice: null, change: null }],
];

const stateOf = perUser((user) => ({
  videoAfterLesson: "private" as After,
  videos: new Map<string, Video>(makeVideos()),
  /** YouTube does not answer (see `liveControl`). */
  youtubeDown: false,
  lessons: make(user === "anon" ? null : user),
  mutes: new Set<string>(),
  reminders: new Set<string>(),
  questions: new Map<string, Schemas["ChatQuestion"][]>(),
  channel: { connected: false, configured: true, channelTitle: null as string | null },
}));

const providers: Schemas["LiveProviderOption"][] = [
  { provider: "youtube", available: true },
  { provider: "bbb", available: true },
];

type Control = { lesson?: string; privacy?: Schemas["VideoPrivacy"]; down?: boolean };

/** `POST /e2e/live?user=…`: changes a video in YouTube Studio's place, or takes YouTube away. */
export function liveControl(user: string, { lesson: of, privacy, down }: Control) {
  const state = stateOf(user);
  if (down !== undefined) state.youtubeDown = down;
  if (of && privacy) {
    const video = state.videos.get(of) ?? { choice: null, change: null };
    state.videos.set(of, { ...video, privacy });
  }
  return { ok: true };
}

export function live(routes: ReturnType<typeof router>) {
  const { get, post, put, patch, delete: remove } = routes;
  const mine = (call: Call) => stateOf(call.user ?? "anon");
  const find = (call: Call) => {
    const found = mine(call).lessons.find(({ id: lessonId }) => lessonId === call.params.id);
    if (!found) throw notFound();
    return found;
  };
  const videoOf = (call: Call, found: Lesson): Video => {
    const { videos } = mine(call);
    const video = videos.get(found.id) ?? { privacy: null, choice: null, change: null };
    videos.set(found.id, video);
    return video;
  };
  const afterOf = (call: Call, found: Lesson): Schemas["LiveVideoAfter"] | null => {
    if (found.provider !== "youtube") return null;
    const { choice } = videoOf(call, found);
    const { videoAfterLesson } = mine(call);
    return { choice, default: videoAfterLesson, effective: choice ?? videoAfterLesson };
  };
  const isOver = ({ state }: Lesson) => state === "ended" || state === "recording_ready";

  /** Makes the wanted change, or not when YouTube is away; the recording follows, as in core-api. */
  const makeVideo = (call: Call, found: Lesson, target: After) => {
    const video = videoOf(call, found);
    const down = mine(call).youtubeDown;
    video.change = down
      ? change(target, { state: "pending", problem: "unavailable", nextAttemptAt: at(0.5) })
      : change(target);
    if (!down) video.privacy = target;
    if (!isOver(found)) return;
    const shown = !down && target === "unlisted" && found.record;
    found.state = shown ? "recording_ready" : "ended";
    found.recordingUrl = shown ? RECORDING_URL : null;
  };
  const videoView = (call: Call, found: Lesson, staff: boolean): Schemas["LiveVideo"] => {
    const video = videoOf(call, found);
    const down = mine(call).youtubeDown && video.privacy !== null;
    const told = video.change && {
      ...video.change,
      detail: staff ? video.change.detail : null,
    };
    const shown: Schemas["LiveVideo"] = {
      privacy: down ? null : video.privacy,
      problem: down ? "unavailable" : null,
      detail: down && staff ? "the fake YouTube is down" : null,
      simulated: false,
      afterLesson: afterOf(call, found) ?? {
        choice: null,
        default: mine(call).videoAfterLesson,
        effective: mine(call).videoAfterLesson,
      },
      change: told,
      canHide: (found.state === "live" || isOver(found)) && (down || video.privacy !== "private"),
    };
    // The worker's turn: a change that waits is made by the next look.
    if (video.change?.state === "pending" && video.change.attempts === 0) {
      makeVideo(call, found, video.change.target);
    }
    return shown;
  };
  const youtubeOnly = (found: Lesson) => {
    if (found.provider !== "youtube") throw new Fail(409, "conflict");
    return found;
  };
  const chooseVideo = (call: Call, found: Lesson, staff: boolean) => {
    const { afterLesson } = call.body as Schemas["LiveVideoChoice"];
    videoOf(call, youtubeOnly(found)).choice = afterLesson;
    if (isOver(found)) makeVideo(call, found, afterLesson ?? mine(call).videoAfterLesson);
    return videoView(call, found, staff);
  };
  const hideVideo = (call: Call, found: Lesson, staff: boolean) => {
    const { confirmLive } = call.body as Schemas["HideVideo"];
    if (youtubeOnly(found).state === "live" && !confirmLive) {
      throw new Fail(
        409,
        "lesson-on-air",
        "Dars hozir efirda. Videoni yashirsangiz, oʻquvchilar uni koʻra olmay qoladi.",
      );
    }
    videoOf(call, found).choice = "private";
    makeVideo(call, found, "private");
    return videoView(call, found, staff);
  };
  const endLesson = (call: Call, found: Lesson) => {
    found.state = "ended";
    found.endedAt = at(0);
    const after = afterOf(call, found);
    if (after) {
      videoOf(call, found).change = change(after.effective, { state: "pending", attempts: 0 });
    }
  };

  /** The lesson as this caller sees it (reminder flag per caller, the video for its teacher). */
  const view = (call: Call, found: Lesson): Lesson => ({
    ...found,
    videoAfterLesson: found.mine ? afterOf(call, found) : null,
    recordingExpected: found.record && afterOf(call, found)?.effective !== "private",
    viewer: { ...found.viewer, reminder: mine(call).reminders.has(found.id) },
  });
  const teacherOnly = (call: Call) => {
    const found = find(call);
    if (!found.mine) throw new Fail(403, "forbidden");
    return found;
  };

  get("/api/v1/live", (call) => {
    const state = call.query.get("state");
    const classId = call.query.get("classId");
    const wantMine = call.query.get("mine") === "true";
    return mine(call)
      .lessons.filter((l) => !state || l.state === state)
      .filter((l) => !classId || l.classId === classId)
      .filter((l) => !wantMine || l.mine)
      .filter((l) => l.access !== "class" || l.viewer.canWatch || l.mine)
      .map((l) => view(call, l));
  });
  post("/api/v1/live", (call) => {
    const draft = call.body as Schemas["LectureDraft"];
    const created = lesson("later", draft.title, {
      id: id(0xb100 + mine(call).lessons.length),
      mine: true,
      provider: draft.provider,
      startsAt: draft.startsAt,
      durationMin: draft.durationMin,
      classId: draft.classId ?? null,
      access: draft.access ?? "public",
      viewer: { canWatch: true, canModerate: true, reminder: false, denial: null },
    });
    mine(call).lessons.push(created);
    videoOf(call, created).choice = draft.videoAfterLesson ?? null;
    return view(call, created);
  });
  get("/api/v1/live/settings", (call) => ({ videoAfterLesson: mine(call).videoAfterLesson }));
  get("/api/v1/live/{id}/video", (call) => videoView(call, teacherOnly(call), false));
  put("/api/v1/live/{id}/video", (call) => chooseVideo(call, teacherOnly(call), false));
  post("/api/v1/live/{id}/video/hide", (call) => hideVideo(call, teacherOnly(call), false));
  get("/api/v1/live/providers", () => providers);
  get("/api/v1/live/attendance", () => ({ lessons: 4, averagePercent: 78 }));
  get("/api/v1/live/{id}", (call) => view(call, find(call)));
  patch("/api/v1/live/{id}", (call) => {
    const found = teacherOnly(call);
    const { videoAfterLesson, ...patchBody } = call.body as Schemas["LecturePatch"];
    if (videoAfterLesson !== undefined) videoOf(call, found).choice = videoAfterLesson;
    // As core-api: every update asks for an unlisted video.
    if (found.provider === "youtube") videoOf(call, found).privacy = "unlisted";
    for (const [key, value] of Object.entries(patchBody)) {
      if (value !== null && value !== undefined) (found as Record<string, unknown>)[key] = value;
    }
    return view(call, found);
  });
  post("/api/v1/live/{id}/cancel", (call) => {
    const found = teacherOnly(call);
    found.state = "cancelled";
    return view(call, found);
  });
  post("/api/v1/live/{id}/start", (call) => {
    const found = teacherOnly(call);
    found.state = "live";
    found.startedAt = at(0);
    found.viewers = 1;
    return view(call, found);
  });
  post("/api/v1/live/{id}/end", (call) => {
    const found = teacherOnly(call);
    endLesson(call, found);
    return view(call, found);
  });
  get("/api/v1/live/{id}/join", (call) => {
    const found = find(call);
    if (!found.viewer.canWatch) throw new Fail(403, "forbidden");
    if (found.provider === "bbb") {
      // Our own single-use link (60 s); the API makes the room's address when it is opened.
      return {
        kind: "redirect",
        url: `https://api.example.test/api/v1/live/${found.id}/room?ticket=${"ab".repeat(32)}`,
        expiresAt: at(1),
      };
    }
    return {
      kind: "embed",
      url: "https://www.youtube-nocookie.com/embed/abcDEF12345",
      expiresAt: null,
    };
  });
  get("/api/v1/live/{id}/recording", (call) => ({ url: find(call).recordingUrl ?? null }));
  put("/api/v1/live/{id}/reminder", (call) => {
    mine(call).reminders.add(find(call).id);
  });
  remove("/api/v1/live/{id}/reminder", (call) => {
    mine(call).reminders.delete(find(call).id);
  });

  post("/api/v1/live/{id}/chat/ticket", (call) => {
    const found = find(call);
    if (!found.viewer.canWatch) throw new Fail(403, "forbidden");
    return {
      url: `ws://127.0.0.1:4010/api/v1/live/${found.id}/chat/ws?ticket=t-${Date.now()}`,
      expiresAt: at(1),
    };
  });
  get("/api/v1/live/{id}/chat", (call) => {
    find(call);
    return { items: [], nextCursor: null };
  });
  remove("/api/v1/live/{id}/chat/messages/{message_id}", () => undefined);
  put("/api/v1/live/{id}/chat/pin", () => undefined);
  remove("/api/v1/live/{id}/chat/pin", () => undefined);
  put("/api/v1/live/{id}/chat/mutes/{user_id}", (call) => ({
    userId: call.params.user_id!,
    until: at(10),
  }));
  remove("/api/v1/live/{id}/chat/mutes/{user_id}", () => undefined);
  get("/api/v1/live/{id}/questions", (call) => mine(call).questions.get(find(call).id) ?? []);
  put("/api/v1/live/{id}/questions/{question_id}/status", (call) => {
    const { status } = call.body as Schemas["QuestionStatusChange"];
    return {
      id: call.params.question_id!,
      status,
      text: "Port skanerlash va zaiflik skaneri o'rtasida qanday farq bor?",
      votes: 3,
      voted: false,
      askedAt: at(-2),
      author: { id: id(0xa110), name: "Bobur Aliyev", role: "viewer" },
    };
  });

  const KEY = {
    serverUrl: "rtmps://live.example.test:443/live/",
    streamKey: "sk_test_4f9a7c21d0e8",
    backupServerUrl: null,
  };
  /** The key of a video that is not unlisted is refused (backend D-270). */
  const unlisted = (call: Call) => {
    const found = teacherOnly(call);
    if (videoOf(call, found).privacy === "unlisted") return;
    throw new Fail(
      409,
      "video-not-unlisted",
      "Darsning YouTube videosi «havola orqali» holatida emas, shuning uchun translyatsiya kaliti berilmaydi.",
    );
  };
  post("/api/v1/live/{id}/stream-key", (call) => {
    unlisted(call);
    return KEY;
  });
  post("/api/v1/live/{id}/stream-key/rotate", (call) => {
    unlisted(call);
    KEY.streamKey = `sk_test_${Math.random().toString(16).slice(2, 14)}`;
    return KEY;
  });
  get("/api/v1/live/{id}/studio", (call) => {
    const found = teacherOnly(call);
    return {
      lesson: view(call, found),
      ingest:
        found.provider === "youtube"
          ? {
              serverUrl: KEY.serverUrl,
              backupServerUrl: null,
              keyAvailable: true,
              keyAvailableFrom: at(-10),
            }
          : null,
      stats: {
        viewers: found.viewers ?? 0,
        peakViewers: 57,
        questions: 6,
        pendingQuestions: 2,
        durationSec: 1260,
      },
    };
  });

  // Admin
  const admin = (call: Call): Schemas["AdminLiveLesson"][] =>
    mine(call).lessons.map((l) => ({
      id: l.id,
      title: l.title,
      access: l.access,
      classId: l.classId,
      className: l.className,
      durationMin: l.durationMin,
      endedAt: l.endedAt,
      peakViewers: l.state === "recording_ready" ? 57 : l.viewers,
      provider: l.provider,
      recordingUrl: l.recordingUrl,
      startedAt: l.startedAt,
      startsAt: l.startsAt,
      state: l.state,
      teacherId: id(0xa101),
      teacherName: l.teacherName,
      videoAfterLesson: afterOf(call, l),
    }));
  get("/api/v1/admin/live/settings", (call) => ({
    videoAfterLesson: mine(call).videoAfterLesson,
  }));
  put("/api/v1/admin/live/settings", (call) => {
    const { videoAfterLesson } = call.body as Schemas["LiveSettings"];
    // Lessons that are over keep their video as it is.
    mine(call).videoAfterLesson = videoAfterLesson;
    return { videoAfterLesson };
  });
  get("/api/v1/admin/live/video-problems", (call) =>
    mine(call).lessons.flatMap((l) => {
      const { change: last } = videoOf(call, l);
      return last?.problem ? [{ lessonId: l.id, title: l.title, change: last }] : [];
    }),
  );
  get("/api/v1/admin/live/{id}/video", (call) => videoView(call, find(call), true));
  put("/api/v1/admin/live/{id}/video", (call) => chooseVideo(call, find(call), true));
  post("/api/v1/admin/live/{id}/video/hide", (call) => hideVideo(call, find(call), true));
  post("/api/v1/admin/live/{id}/video/retry", (call) => {
    const found = find(call);
    const { change: last } = videoOf(call, found);
    if (!last || last.state === "done") throw new Fail(409, "conflict");
    makeVideo(call, found, last.target);
    return videoView(call, found, true);
  });
  get("/api/v1/admin/live", (call) => admin(call));
  get("/api/v1/admin/live/stats", () => ({
    monthLessons: 14,
    watchMinutes: 5230,
    recordings: 9,
    recordingMinutes: 840,
  }));
  get("/api/v1/admin/live/providers", () => providers);
  get("/api/v1/admin/live/youtube", (call) => ({
    ...mine(call).channel,
    channelId: null,
    connectedAt: null,
  }));
  // Google's consent and core-api's callback in one step (D-219): the channel is connected and the
  // "authorization address" is already the admin page that the callback sends the browser to.
  post("/api/v1/admin/live/youtube/connect", (call) => {
    Object.assign(mine(call).channel, { connected: true, channelTitle: "KubeSec.uz" });
    return { authorizeUrl: "http://localhost:3101/live?youtube=connected" };
  });
  remove("/api/v1/admin/live/youtube", (call) => {
    Object.assign(mine(call).channel, { connected: false, channelTitle: null });
  });
  post("/api/v1/admin/live", (call) => {
    const draft = call.body as Schemas["AdminLiveLessonDraft"];
    const created: Schemas["AdminLiveLesson"] = {
      id: id(0xb200 + mine(call).lessons.length),
      title: draft.title,
      access: draft.access ?? "public",
      classId: draft.classId ?? null,
      className: null,
      durationMin: draft.durationMin,
      provider: draft.provider,
      startsAt: draft.startsAt,
      state: "scheduled",
      teacherId: draft.teacherId,
      teacherName: "[O'QITUVCHI]",
    };
    mine(call).lessons.push(
      lesson("later", draft.title, {
        id: created.id,
        startsAt: draft.startsAt,
        provider: draft.provider,
      }),
    );
    mine(call).videos.set(created.id, {
      privacy: null,
      choice: draft.videoAfterLesson ?? null,
      change: null,
    });
    return created;
  });
  const adminLesson = (call: Call) =>
    admin(call).find(({ id: lessonId }) => lessonId === call.params.id) ??
    (() => {
      throw notFound();
    })();
  get("/api/v1/admin/live/{id}", (call) => adminLesson(call));
  for (const [action, state] of [
    ["start", "live"],
    ["end", "ended"],
    ["cancel", "cancelled"],
  ] as const) {
    post(`/api/v1/admin/live/{id}/${action}` as "/api/v1/admin/live/{id}/start", (call) => {
      const found = find(call);
      if (action === "end") endLesson(call, found);
      else found.state = state;
      return adminLesson(call);
    });
  }
  patch("/api/v1/admin/live/{id}", (call) => adminLesson(call));
}
