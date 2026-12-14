import type { ActivityLevel } from "@kubesec/ui";

/** Profile.dc.html and Certificates.dc.html — the signed-in learner's public profile. */

export const profile = {
  name: "[ISM FAMILIYA]",
  role: "DevOps muhandisi",
  city: "Toshkent",
  joined: "[SANA]",
  skills: ["RBAC", "NetworkPolicy", "Vault"],
  /** Kept as "#" until profiles link real accounts (agreed). */
  githubUrl: "#",
};

export const profileStats = [
  { key: "courses", value: "[N]" },
  { key: "labs", value: "[N]" },
  { key: "ctf", value: "#[N]" },
  { key: "kube", value: "[N]" },
] as const;

/** 26 weeks × 4 rows, the design's sample pattern (levels 0–3). */
const SHADE: ActivityLevel[] = [0, 1, 0, 2, 0, 3, 0];
export const profileActivity: ActivityLevel[] = Array.from(
  { length: 104 },
  (_, i) => SHADE[(i * 5 + (i % 3)) % 7]!,
);

export type Certificate = {
  title: string;
  id: string;
  date: string;
  /** Kept as "#" until certificates are issued by the API (agreed). */
  pdfUrl: string;
  shareUrl: string;
};

export const certificates: Certificate[] = [
  "RBAC va ServiceAccount",
  "Kubernetes xavfsizlik asoslari",
  "Pod Security Standards",
].map((title) => ({ title, id: "[SERT-ID]", date: "[SANA]", pdfUrl: "#", shareUrl: "#" }));

/** Shown as text and copied by "Havolani nusxalash". */
export const certificateVerifyUrl = "kubesec.uz/verify/[SERT-ID]";

export type AchievementTone = "blue" | "green" | "warning" | "sky" | "muted";

export const achievements: {
  glyph: string;
  title: string;
  description: string;
  tone: AchievementTone;
}[] = [
  { glyph: "1", title: "Birinchi lab", description: "Birinchi labni tugatdingiz", tone: "blue" },
  {
    glyph: "7",
    title: "7 kunlik seriya",
    description: "Ketma-ket 7 kun oʻqidingiz",
    tone: "green",
  },
  { glyph: "⚑", title: "Birinchi bayroq", description: "CTFʼda birinchi bayroq", tone: "warning" },
  { glyph: "R", title: "RBAC ustasi", description: "RBAC kursini tugatdingiz", tone: "sky" },
  { glyph: "?", title: "[YUTUQ NOMI]", description: "[Shart]", tone: "muted" },
  { glyph: "?", title: "[YUTUQ NOMI]", description: "[Shart]", tone: "muted" },
];
