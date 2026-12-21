import type { Schemas } from "@kubesec/api-client";
import { UZBEK, id } from "./http.ts";

/** The course the design draws in full (CourseDetail, Lesson, Lab, Exam). */
export const COURSE = "pod-security-standards";
export const COURSE_TITLE = "Pod Security Standards";

type Lesson = Schemas["LessonOutline"];
let lessonNumber = 0;
const lesson = (
  kind: Schemas["LessonKind"],
  slug: string,
  title: string,
  extra: Partial<Lesson> = {},
): Lesson => ({ id: id(0x1000 + ++lessonNumber), kind, slug, title, ...UZBEK, ...extra });
const video = (slug: string, title: string, durationSeconds: number) =>
  lesson("video", slug, title, { durationSeconds });

export const modules: Schemas["ModuleOutline"][] = [
  {
    id: id(0x901),
    ...UZBEK,
    title: "1. Kirish: nega pod xavfsizligi muhim",
    lessons: [
      video("pod-hujum-yuzasi", "Pod hujum yuzasi", 401),
      video("konteynerdan-qochish-misollari", "Konteynerdan qochish misollari", 492),
      lesson("lab", "hujumni-takrorlash", "Lab: hujumni takrorlash"),
    ],
  },
  {
    id: id(0x902),
    ...UZBEK,
    title: "2. securityContext",
    lessons: [
      video("runasnonroot-va-runasuser", "runAsNonRoot va runAsUser", 313),
      lesson("text", "capabilities", "capabilities va readOnlyRootFilesystem"),
      lesson("lab", "pod-security-01", "Lab 01: rootʼni taqiqlash", { short: "Lab 01" }),
    ],
  },
  {
    id: id(0x903),
    ...UZBEK,
    title: "3. Pod Security Admission",
    lessons: [
      video("privileged-baseline-restricted", "privileged, baseline, restricted", 440),
      video("enforce-audit-warn-rejimlari", "enforce, audit, warn rejimlari", 356),
      lesson("lab", "pod-security-03", "Lab 03: privileged podni bloklash", { short: "Lab 03" }),
      lesson("quiz", "modul-testi", "Modul testi", { questionCount: 3 }),
    ],
  },
];

export const lessons = modules.flatMap((module) => module.lessons);

const options = (first: number, ...texts: string[]) =>
  texts.map((text, i) => ({ id: id(first + i), text }));

/** Quiz and exam questions; the first option is never the right one. */
export const questions: Schemas["AttemptQuestion"][] = [
  {
    id: id(0x3010),
    position: 1,
    text: "Pod Security Admission qaysi darajada yoqiladi?",
    options: options(0x3011, "Klaster", "Namespace", "Node"),
    hint: "Namespace labelʼlarini eslang.",
  },
  {
    id: id(0x3020),
    position: 2,
    text: "team-a namespaceʼida qaysi Pod Security darajasi yoqilgan?",
    options: options(0x3021, "privileged", "baseline", "restricted"),
    hint: "kubectl get ns team-a --show-labels",
  },
  {
    id: id(0x3030),
    position: 3,
    text: "warn rejimi podni bloklaydimi?",
    options: options(0x3031, "Ha", "Yoʻq"),
    hint: null,
  },
];
const right: Record<string, string> = {
  [id(0x3010)]: id(0x3012),
  [id(0x3020)]: id(0x3022),
  [id(0x3030)]: id(0x3032),
};

export function grade(answers: Map<string, string>) {
  const review = questions.map(({ id: questionId, text }) => ({
    questionId,
    text,
    correct: answers.get(questionId) === right[questionId],
  }));
  const correct = review.filter((item) => item.correct).length;
  return { review, correct, total: questions.length, score: Math.round((correct / 3) * 100) };
}
