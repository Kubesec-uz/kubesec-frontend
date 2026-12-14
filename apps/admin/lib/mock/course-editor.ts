import type { CourseStatus } from "./courses";

/** AdminCourseEditor.dc.html: the one designed editor (POD-210). */
export type LessonKind = "video" | "text" | "lab" | "test";

export const courseEditor = {
  id: "pod-210",
  title: "Pod Security Standards",
  code: "POD-210",
  status: "published" as CourseStatus,
  /** The public course page ("Oldindan koʻrish"). */
  publicPath: "/courses/pod-security-standards",
  modules: [
    {
      title: "1. Kirish",
      lessons: [
        { title: "Pod hujum yuzasi", kind: "video" },
        { title: "Konteynerdan qochish misollari", kind: "text" },
      ],
    },
    {
      title: "2. securityContext",
      lessons: [
        { title: "runAsNonRoot va runAsUser", kind: "video" },
        { title: "Lab 01: rootʼni taqiqlash", kind: "lab" },
      ],
    },
    {
      title: "3. Pod Security Admission",
      lessons: [
        { title: "privileged, baseline, restricted", kind: "video" },
        { title: "Lab 03: privileged podni bloklash", kind: "lab" },
        { title: "Modul testi", kind: "test" },
      ],
    },
  ] as { title: string; lessons: { title: string; kind: LessonKind }[] }[],
  fields: {
    name: "Pod Security Standards",
    code: "POD-210",
    level: "Oʻrta",
    price: "[NARX]",
    description: "Podlarni xavfsiz sozlashni oʻrganing…",
  },
};

export const lessonKindTone = {
  video: "muted",
  text: "muted",
  lab: "green",
  test: "warning",
} as const;
