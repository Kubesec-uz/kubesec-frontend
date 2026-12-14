/**
 * Course page content (CourseDetail.dc.html). Only POD-210 "Pod Security Standards" is
 * designed; other catalog slugs have no page yet (design gap, docs/decisions.md).
 */
import type { LessonKind } from "@kubesec/ui";

export type CourseLesson = { kind: LessonKind; title: string; duration: string };
export type CourseModule = { title: string; lessons: CourseLesson[] };
export type CourseDetail = {
  slug: string;
  title: string;
  topics: string[];
  summary: string;
  /** Author cards: name and role placeholders. */
  authors: { name: string; role: string }[];
  outcomes: string[];
  modules: CourseModule[];
  description: string;
  /** "Included" tiles: glyph and label. */
  includes: { glyph: string; label: string }[];
};

export const courseDetails: CourseDetail[] = [
  {
    slug: "pod-security-standards",
    title: "Pod Security Standards",
    topics: ["Kubernetes", "Xavfsizlik", "DevSecOps", "CKS"],
    summary:
      "Podlarni xavfsiz sozlash: securityContext, baseline va restricted profillar, Pod Security Admission va ularni haqiqiy klasterda tekshirish.",
    authors: [
      { name: "[MUALLIF]", role: "[LAVOZIM]" },
      { name: "[MUALLIF]", role: "[LAVOZIM]" },
    ],
    outcomes: [
      "Kubernetes hujum yuzasini tushunish",
      "securityContext bilan podlarni qattiqlashtirish",
      "Pod Security Admission rejimlarini qoʻllash",
      "Namespace darajasidagi siyosatlarni loyihalash",
      "Xavfli sozlamalarni avtomatik aniqlash",
      "Siyosatlarni CI/CD jarayoniga ulash",
    ],
    modules: [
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
      {
        title: "4. Yakuniy topshiriq",
        lessons: [
          { kind: "lab", title: "Namespace siyosatlarini loyihalash", duration: "lab" },
          { kind: "quiz", title: "Yakuniy imtihon", duration: "10 savol" },
        ],
      },
    ],
    description:
      "Bu kurs Kubernetesʼda ishlaydigan ilovalarni pod darajasida himoyalashni oʻrgatadi. Har bir mavzu brauzerdagi haqiqiy klasterda bajariladigan lab bilan mustahkamlanadi.",
    includes: [
      { glyph: "▤", label: "[N] ta modul" },
      { glyph: "≡", label: "[N] ta dars" },
      { glyph: "✓", label: "Sertifikat" },
      { glyph: "▶", label: "[N] soat video" },
      { glyph: ">_", label: "Amaliy lablar" },
      { glyph: "☑", label: "Sinov imtihoni" },
      { glyph: "◎", label: "Telegram hamjamiyat" },
      { glyph: "?", label: "Ustoz yordami" },
    ],
  },
];

export function getCourseDetail(slug: string) {
  return courseDetails.find((course) => course.slug === slug);
}
