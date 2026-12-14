import type { ActivityLevel, CourseLevel, LessonKind } from "@kubesec/ui";

/**
 * Learner app data for the one course the design draws in full (Lesson.dc.html, Lab.dc.html,
 * Exam.dc.html, ExamResult.dc.html). Placeholders are kept as designed.
 */

/** Without a Keycloak session (local stub) the cabinet shows the design's user. */
export const mockLearner = { name: "[ISM]", initials: "JA" };

export type LearnItem = {
  slug: string;
  kind: LessonKind;
  title: string;
  /** "06:41", "—" (lab) or "10 savol" (quiz). */
  duration: string;
  done: boolean;
  /** Short name for "Keyingi: …" links, e.g. "Lab 03". Defaults to the title. */
  short?: string;
};

export type LearnModule = {
  title: string;
  /** Module completion, 0–100. */
  progress: number;
  /** The design draws the ring blue for started modules and grey for the rest. */
  highlighted: boolean;
  items: LearnItem[];
};

export type LearnCourse = {
  slug: string;
  code: string;
  title: string;
  progress: number;
  modules: LearnModule[];
};

export const learnCourses: LearnCourse[] = [
  {
    slug: "pod-security-standards",
    code: "POD-210",
    title: "Pod Security Standards",
    progress: 34,
    modules: [
      {
        title: "Kirish va asoslar",
        progress: 75,
        highlighted: true,
        items: [
          {
            slug: "pod-hujum-yuzasi",
            kind: "video",
            title: "Pod hujum yuzasi",
            duration: "06:41",
            done: true,
          },
          {
            slug: "konteynerdan-qochish-misollari",
            kind: "video",
            title: "Konteynerdan qochish misollari",
            duration: "08:12",
            done: true,
          },
          {
            slug: "hujumni-takrorlash",
            kind: "lab",
            title: "Lab: hujumni takrorlash",
            duration: "—",
            done: true,
          },
        ],
      },
      {
        title: "securityContext",
        progress: 50,
        highlighted: true,
        items: [
          {
            slug: "runasnonroot-va-runasuser",
            kind: "video",
            title: "runAsNonRoot va runAsUser",
            duration: "05:13",
            done: true,
          },
          {
            slug: "pod-security-01",
            kind: "lab",
            title: "Lab 01: rootʼni taqiqlash",
            duration: "—",
            done: false,
            short: "Lab 01",
          },
        ],
      },
      {
        title: "Pod Security Admission",
        progress: 9,
        highlighted: false,
        items: [
          {
            slug: "privileged-baseline-restricted",
            kind: "video",
            title: "privileged, baseline, restricted",
            duration: "07:20",
            done: false,
          },
          {
            slug: "enforce-audit-warn-rejimlari",
            kind: "video",
            title: "enforce, audit, warn rejimlari",
            duration: "05:56",
            done: false,
          },
          {
            slug: "pod-security-03",
            kind: "lab",
            title: "Lab 03: privileged podni bloklash",
            duration: "—",
            done: false,
            short: "Lab 03",
          },
          {
            slug: "modul-testi",
            kind: "quiz",
            title: "Modul testi",
            duration: "10 savol",
            done: false,
          },
        ],
      },
      {
        title: "Yakuniy topshiriq",
        progress: 0,
        highlighted: false,
        items: [
          {
            slug: "namespace-siyosatlarini-loyihalash",
            kind: "lab",
            title: "Namespace siyosatlarini loyihalash",
            duration: "—",
            done: false,
          },
          {
            slug: "yakuniy-imtihon",
            kind: "quiz",
            title: "Yakuniy imtihon",
            duration: "10 savol",
            done: false,
          },
        ],
      },
    ],
  },
];

export function getLearnCourse(slug: string) {
  return learnCourses.find((course) => course.slug === slug);
}

/**
 * A video lesson with its module and neighbours. As in Lesson.dc.html, "Oldingi dars" is the
 * previous video lesson and "Keyingi" the next practical step (lab or test) after it.
 */
export function getVideoLesson(course: LearnCourse, slug: string) {
  const flat = course.modules.flatMap((module) => module.items.map((item) => ({ item, module })));
  const index = flat.findIndex(({ item }) => item.slug === slug && item.kind === "video");
  if (index < 0) return undefined;
  const previous = flat
    .slice(0, index)
    .reverse()
    .find(({ item }) => item.kind === "video")?.item;
  const next = flat.slice(index + 1).find(({ item }) => item.kind !== "video")?.item;
  return { ...flat[index]!, previous, next };
}

/** The dashboard's "KEYINGISI" lesson. */
export const nextLesson = {
  course: "pod-security-standards",
  lesson: "enforce-audit-warn-rejimlari",
  title: "enforce, audit, warn rejimlari",
  module: "POD SECURITY ADMISSION",
};

/** Dashboard.dc.html course sets per sub-tab (progress values are the design's). */
export type DashboardCourse = {
  slug: string;
  plan: string;
  title: string;
  level: CourseLevel;
  progress: number;
};

export const dashboardCourses: Record<"active" | "done" | "saved", DashboardCourse[]> = {
  active: [
    {
      slug: "pod-security-standards",
      plan: "PRO",
      title: "Pod Security Standards",
      level: 2,
      progress: 34,
    },
    {
      slug: "kubernetes-xavfsizlik-asoslari",
      plan: "BEPUL",
      title: "Kubernetes xavfsizlik asoslari",
      level: 1,
      progress: 82,
    },
    {
      slug: "networkpolicy-amalda",
      plan: "PRO",
      title: "NetworkPolicy amalda",
      level: 2,
      progress: 12,
    },
  ],
  done: [
    {
      slug: "rbac-va-serviceaccount",
      plan: "BEPUL",
      title: "RBAC va ServiceAccount",
      level: 1,
      progress: 100,
    },
    {
      slug: "linux-va-konteyner-asoslari",
      plan: "PRO",
      title: "Linux va konteyner asoslari",
      level: 1,
      progress: 100,
    },
  ],
  saved: [
    {
      slug: "cks-imtihoniga-tayyorgarlik",
      plan: "PRO",
      title: "CKS imtihoniga tayyorgarlik",
      level: 3,
      progress: 0,
    },
    {
      slug: "runtime-himoya-va-falco",
      plan: "PRO",
      title: "Runtime himoya va Falco",
      level: 3,
      progress: 0,
    },
  ],
};

/** Dashboard.dc.html "Siz uchun tavsiyalar". `slug` links to the catalog when it has the course. */
export const dashboardRecommendations: {
  kind: string;
  title: string;
  level: CourseLevel;
  slug?: string;
}[] = [
  { kind: "KURS", title: "Supply chain xavfsizligi", level: 2, slug: "supply-chain-xavfsizligi" },
  { kind: "LAB", title: "Lab: NetworkPolicy default-deny", level: 2 },
  { kind: "KURS", title: "Vault bilan secretlar", level: 2, slug: "vault-bilan-secretlar" },
  { kind: "OʻQUV YOʻLI", title: "CKS tayyorgarlik yoʻli", level: 3 },
];

/** Dashboard.dc.html "UMUMIY FAOLLIK". */
export const dashboardStats = [
  { icon: "video", value: "[N] soat", label: "VIDEO" },
  { icon: "terminal", value: "[N] soat", label: "LAB" },
  { icon: "certificate", value: "[N]", label: "SERTIFIKAT" },
  { icon: "book", value: "[N]", label: "KURSLAR" },
] as const;

/**
 * Dashboard.dc.html month grid: the design's shading formula (days after the 14th empty, the
 * rest cycling through the shades; levels as in ActivityHeatmap).
 */
export const dashboardMonthActivity: ActivityLevel[] = (() => {
  const shade: ActivityLevel[] = [0, 0, 1, 0, 2, 0, 3];
  return Array.from({ length: 31 }, (_, i) => (i > 13 ? 0 : shade[(i * 3 + 1) % 7]!));
})();

/** The design shows December 2026; the selectors offer the agreed years. */
export const activityYears = ["2025", "2026"];
export const activityDefault = { month: 11, year: "2026" };

/**
 * Lesson.dc.html player. Without a stream the player shows the design's static state
 * ("00:24 / [MM:SS]", 8%). Set NEXT_PUBLIC_LESSON_HLS_URL to an HLS test playlist to play it.
 */
export const lessonPlayer = {
  src: process.env.NEXT_PUBLIC_LESSON_HLS_URL || null,
  position: "00:24",
  duration: "[MM:SS]",
  progress: 8,
};
