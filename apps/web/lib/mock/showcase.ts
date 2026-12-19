/**
 * Copy for the /ui showcase, taken verbatim from design/source/*.dc.html (only the Uzbek
 * apostrophes are normalised, as agreed). Placeholders such as [N], [NARX], [SANA] stay as
 * designed. Nothing here is invented.
 */
import type { ActivityLevel, CourseLevel, StepState } from "@kubesec/ui";

/** Main.dc.html — "Top kurslar" tab. */
export const homeCourses: {
  tag: string;
  title: string;
  level: CourseLevel;
  description: string;
}[] = [
  {
    tag: "Amaliy kurs",
    title: "Kubernetes xavfsizlik asoslari",
    level: 1,
    description: "Klaster arxitekturasi, hujum yuzasi va 4C modeli — amaliy lablar bilan.",
  },
  {
    tag: "Amaliy kurs",
    title: "Pod Security Standards",
    level: 2,
    description: "securityContext, restricted profil va Pod Security Admissionʼni amalda qoʻllash.",
  },
  {
    tag: "Sertifikatga tayyorgarlik",
    title: "CKS imtihoniga tayyorgarlik",
    level: 3,
    description: "Imtihon formatidagi mashqlar, vaqt boshqaruvi va brauzerdagi amaliy testlar.",
  },
];

/** Main.dc.html tag colours. */
export const homeTagColor: Record<string, string> = {
  "Sertifikatga tayyorgarlik": "var(--color-warning)",
  "Amaliy kurs": "var(--color-accent)",
  "Kasb treki": "var(--color-green-light)",
  "Oʻquv yoʻli": "var(--color-accent-hover)",
};

/** Main.dc.html home tabs. */
export const homeTabs = ["Top kurslar", "Kasb treklari", "Oʻquv yoʻllari", "Sertifikatlar"];

/** Courses.dc.html — first three catalog cards. */
export const catalogCourses: {
  code: string;
  title: string;
  level: CourseLevel;
  tag: string;
  tagColor: string;
  cover: string;
  description: string;
}[] = [
  {
    code: "K8S-101",
    title: "Kubernetes xavfsizlik asoslari",
    level: 1,
    tag: "Amaliy kurs",
    tagColor: "var(--color-accent)",
    cover: "var(--gradient-cover-navy)",
    description: "Klaster arxitekturasi, hujum yuzasi va 4C modeli.",
  },
  {
    code: "SUP-220",
    title: "Supply chain xavfsizligi",
    level: 2,
    tag: "Yangi",
    tagColor: "var(--color-green-light)",
    cover: "var(--gradient-cover-green)",
    description: "Trivy skanerlash, image imzolash va Harbor siyosatlari.",
  },
  {
    code: "CKS-400",
    title: "CKS imtihoniga tayyorgarlik",
    level: 3,
    tag: "Sertifikatga tayyorgarlik",
    tagColor: "var(--color-warning)",
    cover: "var(--gradient-cover-rust)",
    description: "Imtihon formatidagi mashqlar va vaqt boshqaruvi.",
  },
];

/** Courses.dc.html filters. */
export const catalogFilters = {
  plans: ["Bepul", "Pro", "Jamoa"],
  certs: ["CKA", "CKAD", "CKS", "KCSA"],
};

/** Dashboard.dc.html — "JARAYONDA" set. Progress values are the design's. */
export const dashboardCourses: {
  plan: string;
  title: string;
  level: CourseLevel;
  progress: number;
}[] = [
  { plan: "PRO", title: "Pod Security Standards", level: 2, progress: 34 },
  { plan: "BEPUL", title: "Kubernetes xavfsizlik asoslari", level: 1, progress: 82 },
  { plan: "PRO", title: "NetworkPolicy amalda", level: 2, progress: 12 },
];

/** Dashboard.dc.html recommendations. */
export const recommendations: { kind: string; title: string; level: CourseLevel }[] = [
  { kind: "KURS", title: "Supply chain xavfsizligi", level: 2 },
  { kind: "LAB", title: "Lab: NetworkPolicy default-deny", level: 2 },
  { kind: "OʻQUV YOʻLI", title: "CKS tayyorgarlik yoʻli", level: 3 },
];

export const dashboardTabs = {
  main: ["MENING OʻQISHLARIM", "BARCHA KURSLAR", "OʻQUV YOʻLLARI"],
  sub: ["JARAYONDA ([N])", "TUGATILGAN ([N])", "SAQLANGAN ([N])"],
};

/** Seven days of levels that the grids below cycle through: every one of the five levels. */
const SHADES: ActivityLevel[] = [0, 1, 0, 2, 3, 0, 4];

/**
 * Dashboard.dc.html month grid: the design's shading formula
 * (days after the 14th empty, the rest cycling through the five levels).
 */
export const monthActivity: ActivityLevel[] = (() => {
  const shade = SHADES;
  return Array.from({ length: 31 }, (_, i) => (i > 13 ? 0 : shade[(i * 3 + 1) % 7]!));
})();

/** Profile.dc.html 26-column grid, same formula over 26 × 7 days. */
export const halfYearActivity: ActivityLevel[] = (() => {
  const shade = SHADES;
  return Array.from({ length: 26 * 7 }, (_, i) => shade[(i * 3 + 1) % 7]!);
})();

/** Dashboard.dc.html "UMUMIY FAOLLIK". */
export const activityStats = [
  { value: "[N] soat", label: "VIDEO" },
  { value: "[N] soat", label: "LAB" },
  { value: "[N]", label: "SERTIFIKAT" },
  { value: "[N]", label: "KURSLAR" },
];

/** CourseDetail.dc.html modules. */
export const courseModules: {
  title: string;
  lessons: { kind: "video" | "lab" | "quiz"; title: string; duration: string }[];
}[] = [
  {
    title: "1. Kirish: nega pod xavfsizligi muhim",
    lessons: [
      { kind: "video", title: "Pod hujum yuzasi", duration: "06:41" },
      { kind: "video", title: "Konteynerdan qochish misollari", duration: "08:12" },
      { kind: "lab", title: "Lab: hujumni takrorlash", duration: "lab" },
    ],
  },
  {
    title: "2. securityContext",
    lessons: [
      { kind: "video", title: "runAsNonRoot va runAsUser", duration: "05:13" },
      { kind: "video", title: "capabilities va readOnlyRootFilesystem", duration: "07:02" },
      { kind: "lab", title: "Lab 01: rootʼni taqiqlash", duration: "lab" },
    ],
  },
  {
    title: "3. Pod Security Admission",
    lessons: [
      { kind: "video", title: "privileged, baseline, restricted", duration: "07:20" },
      { kind: "video", title: "enforce, audit, warn rejimlari", duration: "05:56" },
      { kind: "lab", title: "Lab 03: privileged podni bloklash", duration: "lab" },
      { kind: "quiz", title: "Modul testi", duration: "10 savol" },
    ],
  },
];

/** Lesson.dc.html sidebar modules (percentages are the design's). */
export const lessonModules: {
  title: string;
  progress: number;
  highlighted: boolean;
  lessons: {
    kind: "video" | "lab" | "quiz";
    title: string;
    duration: string;
    done: boolean;
    current?: boolean;
  }[];
}[] = [
  {
    title: "Kirish va asoslar",
    progress: 75,
    highlighted: true,
    lessons: [
      { kind: "video", title: "Pod hujum yuzasi", duration: "06:41", done: true },
      { kind: "video", title: "Konteynerdan qochish misollari", duration: "08:12", done: true },
      { kind: "lab", title: "Lab: hujumni takrorlash", duration: "—", done: true },
    ],
  },
  {
    title: "Pod Security Admission",
    progress: 9,
    highlighted: false,
    lessons: [
      {
        kind: "video",
        title: "privileged, baseline, restricted",
        duration: "07:20",
        done: false,
        current: true,
      },
      { kind: "video", title: "enforce, audit, warn rejimlari", duration: "05:56", done: false },
      { kind: "lab", title: "Lab 03: privileged podni bloklash", duration: "—", done: false },
      { kind: "quiz", title: "Modul testi", duration: "10 savol", done: false },
    ],
  },
];

/** Main.dc.html home demo question (8 dots, question 3). */
export const homeQuiz = {
  question: "team-a namespaceʼida qaysi Pod Security darajasi yoqilgan?",
  options: ["privileged", "baseline", "restricted"],
  correct: "baseline",
  counter: "3 / 8",
  steps: Array.from({ length: 8 }, (_, i): StepState =>
    i < 2 ? "done" : i === 2 ? "current" : "todo",
  ),
};

/** Exam.dc.html options. */
export const examOptions = ["privileged", "baseline", "restricted", "Hech biri"];

/** Lab.dc.html terminal commands (used by the mock shell). */
export const labShell = {
  prompt: "student@lab:~$ ",
  commands: {
    "kubectl get ns team-a --show-labels": [
      "NAME     STATUS   AGE   LABELS",
      "team-a   Active   2m    kubernetes.io/metadata.name=team-a",
    ].join("\n"),
    "kubectl label ns team-a pod-security.kubernetes.io/enforce=restricted":
      "namespace/team-a labeled",
    "kubectl apply -f privileged-pod.yaml -n team-a": [
      `Error from server (Forbidden): pods "debug" is forbidden:`,
      `violates PodSecurity "restricted:latest": privileged`,
    ].join("\n"),
  } as Record<string, string>,
  stopLabel: "Labni toʻxtatish",
};

/** Pricing.dc.html */
export const pricingPlans: {
  name: string;
  price: string;
  cta: string;
  features: string[];
  featured?: boolean;
}[] = [
  {
    name: "Bepul",
    price: "0 soʻm",
    cta: "Bepul boshlash",
    features: [
      "Kirish kurslari",
      "Barcha darsliklar va maqolalar",
      "[N] ta amaliy lab",
      "Hamjamiyat va forum",
    ],
  },
  {
    name: "Pro",
    price: "[NARX] / oy",
    cta: "Proʼga oʻtish",
    featured: true,
    features: [
      "Barcha kurslar",
      "Cheksiz labʼlar",
      "Imtihonlar va sertifikatlar",
      "CTF musobaqalarda ishtirok",
      "CKS tayyorgarlik toʻplami",
    ],
  },
];

export const faq = [
  {
    q: "Bepul tarifda nimalar bor?",
    a: "Kirish kurslari, darsliklar va bir nechta labʼlar bepul. Qolgan kontent Pro tarifida.",
  },
  {
    q: "Lab uchun oʻz klasterim kerakmi?",
    a: "Yoʻq. Har bir lab uchun klaster brauzerda avtomatik ochiladi.",
  },
];

/** Leaderboard.dc.html */
export const leaderboardRows: { rank: string; name: string; you?: boolean }[] = [
  { rank: "#4", name: "[FOYDALANUVCHI]" },
  { rank: "#5", name: "[FOYDALANUVCHI]" },
  { rank: "#6", name: "[FOYDALANUVCHI]" },
  { rank: "#[N]", name: "Siz", you: true },
];
export const leaderboardStats = [
  { label: "SIZNING OʻRNINGIZ", value: "#[N]" },
  { label: "KUBE BALL", value: "[N]" },
  { label: "BAYROQLAR", value: "[N]" },
  { label: "MUSOBAQALAR", value: "[N]" },
];
export const ctfPeriods = ["Hafta", "Oy", "Barcha vaqt"];
export const ctfTabs = ["REYTING", "MUSOBAQALAR", "MENING BAYROQLARIM"];

/** AdminUsers.dc.html */
export const adminUsers: {
  name: string;
  email: string;
  plan: string;
  status: string;
  statusTone: "green" | "danger" | "warning";
  date: string;
}[] = [
  {
    name: "[ISM FAMILIYA]",
    email: "[EMAIL]",
    plan: "Pro",
    status: "Faol",
    statusTone: "green",
    date: "[SANA]",
  },
  {
    name: "[ISM FAMILIYA]",
    email: "[EMAIL]",
    plan: "Bepul",
    status: "Faol",
    statusTone: "green",
    date: "[SANA]",
  },
  {
    name: "[ISM FAMILIYA]",
    email: "[EMAIL]",
    plan: "Bepul",
    status: "Bloklangan",
    statusTone: "danger",
    date: "[SANA]",
  },
  {
    name: "[ISM FAMILIYA]",
    email: "[EMAIL]",
    plan: "Pro",
    status: "Taklif yuborilgan",
    statusTone: "warning",
    date: "[SANA]",
  },
];
export const adminUserColumns = {
  user: "FOYDALANUVCHI",
  email: "EMAIL",
  plan: "TARIF",
  status: "HOLAT",
  registered: "ROʻYXATDAN OʻTGAN",
};
export const adminNav = [
  { label: "Umumiy koʻrinish", href: "/" },
  { label: "Foydalanuvchilar", href: "/users" },
  { label: "Kurslar", href: "/courses" },
  { label: "Lablar va klasterlar", href: "/labs" },
  { label: "Imtihonlar", href: "/exams" },
  { label: "Jonli darslar", href: "/live" },
  { label: "Maqolalar", href: "/content" },
  { label: "Toʻlovlar", href: "/payments" },
  { label: "Sozlamalar", href: "/settings" },
];

/** Notifications.dc.html */
export const notifications: { title: string; description: string; unread: boolean }[] = [
  { title: "Lab 03 tekshiruvdan oʻtdi", description: "+[N] KUBE olindi", unread: true },
  {
    title: "Yangi kurs: Runtime himoya va Falco",
    description: "Kurslar boʻlimida mavjud",
    unread: true,
  },
  {
    title: "Imtihon eslatmasi",
    description: "POD-210 yakuniy imtihoni [SANA] gacha",
    unread: false,
  },
];

/** Certificates.dc.html */
export const certificate = {
  title: "RBAC va ServiceAccount",
  meta: "ID: [SERT-ID] · [SANA]",
  verified: "Tasdiqlangan",
  pdf: "PDF yuklab olish",
  share: "Ulashish",
};

/** Settings.dc.html notification toggles. */
export const settingsToggles = [
  { id: "a", label: "Yangi kurslar haqida email", description: "Oyiga koʻpi bilan 2 marta" },
  { id: "b", label: "Lab va imtihon eslatmalari", description: "Telegram va email orqali" },
  { id: "c", label: "Hamjamiyat tadbirlari", description: "Meetup va CTF eʼlonlari" },
];

/** Checkout.dc.html */
export const checkoutPeriods = [
  { value: "monthly", title: "Oylik", description: "[NARX] / oy" },
  { value: "yearly", title: "Yillik", description: "[NARX] / yil · [N]% tejash" },
];

/** Lab.dc.html stop dialog. */
export const stopDialog = {
  title: "Labni toʻxtatasizmi?",
  description:
    "Klaster oʻchiriladi va saqlanmagan oʻzgarishlar yoʻqoladi. Progressingiz saqlanib qoladi.",
  cancel: "Bekor qilish",
  confirm: "Ha, toʻxtatish",
};

/** Dashboard / Playgrounds / Activity dropdowns — contents as agreed. */
export const dropdowns = {
  courses: ["Kurslarim", "Oʻquv yoʻllari", "Lablar"],
  sort: ["Mashhurlari", "Yangilari", "A–Z"],
  months: [
    "Yanvar",
    "Fevral",
    "Mart",
    "Aprel",
    "May",
    "Iyun",
    "Iyul",
    "Avgust",
    "Sentabr",
    "Oktabr",
    "Noyabr",
    "Dekabr",
  ],
  monthShort: "DEK",
  years: ["2025", "2026"],
};

/** Course detail page meta (CourseDetail.dc.html). */
export const userInitials = "JA";
export const levelLabels: Record<CourseLevel, string> = {
  1: "Boshlangʻich",
  2: "Oʻrta",
  3: "Yuqori",
};
