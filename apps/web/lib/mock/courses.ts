/**
 * Course catalog (Courses.dc.html) and the home page course tabs (Main.dc.html).
 * Copy is verbatim from the design; Uzbek apostrophes normalised. No invented fields:
 * plan / track / certificate per course are not in the design, so they are not here.
 */
import type { CourseLevel } from "@kubesec/ui";

export type CourseTag =
  "Amaliy kurs" | "Yangi" | "Sertifikatga tayyorgarlik" | "Kasb treki" | "Oʻquv yoʻli";

/** Tag fill colours from the design. */
export const tagColor: Record<CourseTag, string> = {
  "Amaliy kurs": "var(--color-accent)",
  Yangi: "var(--color-green-light)",
  "Sertifikatga tayyorgarlik": "var(--color-warning)",
  "Kasb treki": "var(--color-green-light)",
  "Oʻquv yoʻli": "var(--color-accent-hover)",
};

export type CatalogCourse = {
  slug: string;
  code: string;
  title: string;
  level: CourseLevel;
  tag: CourseTag;
  /** CSS background of the cover. */
  cover: string;
  description: string;
};

export const catalogCourses: CatalogCourse[] = [
  {
    slug: "kubernetes-xavfsizlik-asoslari",
    code: "K8S-101",
    title: "Kubernetes xavfsizlik asoslari",
    level: 1,
    tag: "Amaliy kurs",
    cover: "var(--gradient-cover-navy)",
    description: "Klaster arxitekturasi, hujum yuzasi va 4C modeli.",
  },
  {
    slug: "pod-security-standards",
    code: "POD-210",
    title: "Pod Security Standards",
    level: 2,
    tag: "Amaliy kurs",
    cover: "var(--gradient-cover-blue)",
    description: "securityContext, restricted profil va admission nazorati.",
  },
  {
    slug: "networkpolicy-amalda",
    code: "NET-201",
    title: "NetworkPolicy amalda",
    level: 2,
    tag: "Amaliy kurs",
    cover: "var(--gradient-cover-cyan)",
    description: "Default-deny, namespace izolyatsiyasi va egress nazorati.",
  },
  {
    slug: "supply-chain-xavfsizligi",
    code: "SUP-220",
    title: "Supply chain xavfsizligi",
    level: 2,
    tag: "Yangi",
    cover: "var(--gradient-cover-green)",
    description: "Trivy skanerlash, image imzolash va Harbor siyosatlari.",
  },
  {
    slug: "vault-bilan-secretlar",
    code: "SEC-230",
    title: "Vault bilan secretlar",
    level: 2,
    tag: "Amaliy kurs",
    cover: "var(--gradient-cover-amber)",
    description: "Vault Agent Injector va dinamik secretlar.",
  },
  {
    slug: "cks-imtihoniga-tayyorgarlik",
    code: "CKS-400",
    title: "CKS imtihoniga tayyorgarlik",
    level: 3,
    tag: "Sertifikatga tayyorgarlik",
    cover: "var(--gradient-cover-rust)",
    description: "Imtihon formatidagi mashqlar va vaqt boshqaruvi.",
  },
];

/** Catalog filter groups (Courses.dc.html). Only "Daraja" has matching course data. */
export const catalogFilters = {
  plan: ["Bepul", "Pro", "Jamoa"],
  track: [
    "DevSecOps muhandisi",
    "Kubernetes administratori",
    "Platforma muhandisi",
    "Bulut xavfsizligi",
  ],
  cert: ["CKA", "CKAD", "CKS", "KCSA"],
} as const;

export type HomeCard = {
  tag: CourseTag;
  title: string;
  level: CourseLevel;
  description: string;
  /** Catalog course this card opens, when there is one. */
  slug?: string;
};

export type HomeTab = "top" | "career" | "paths" | "cert";

/** Main.dc.html course tabs. */
export const homeCards: Record<HomeTab, HomeCard[]> = {
  top: [
    {
      tag: "Amaliy kurs",
      title: "Kubernetes xavfsizlik asoslari",
      level: 1,
      description: "Klaster arxitekturasi, hujum yuzasi va 4C modeli — amaliy lablar bilan.",
      slug: "kubernetes-xavfsizlik-asoslari",
    },
    {
      tag: "Amaliy kurs",
      title: "Pod Security Standards",
      level: 2,
      description:
        "securityContext, restricted profil va Pod Security Admissionʼni amalda qoʻllash.",
      slug: "pod-security-standards",
    },
    {
      tag: "Sertifikatga tayyorgarlik",
      title: "CKS imtihoniga tayyorgarlik",
      level: 3,
      description: "Imtihon formatidagi mashqlar, vaqt boshqaruvi va brauzerdagi amaliy testlar.",
      slug: "cks-imtihoniga-tayyorgarlik",
    },
    {
      tag: "Amaliy kurs",
      title: "Supply chain xavfsizligi",
      level: 2,
      description: "Trivy bilan skanerlash, image imzolash va ishonchli registry siyosatlari.",
      slug: "supply-chain-xavfsizligi",
    },
    {
      tag: "Amaliy kurs",
      title: "Runtime himoya va Falco",
      level: 3,
      description: "Shubhali syscallʼlarni aniqlash, qoidalar yozish va hodisaga javob.",
    },
  ],
  career: [
    {
      tag: "Kasb treki",
      title: "DevSecOps muhandisi",
      level: 2,
      description:
        "CI/CD xavfsizligi, image skanerlash va siyosatlar — noldan ishga tayyor darajagacha.",
    },
    {
      tag: "Kasb treki",
      title: "Kubernetes administratori",
      level: 2,
      description: "Klasterni oʻrnatish, boshqarish va himoyalash boʻyicha toʻliq trek.",
    },
    {
      tag: "Kasb treki",
      title: "Bulut xavfsizligi mutaxassisi",
      level: 3,
      description: "IAM, tarmoq va konteyner xavfsizligi boʻyicha chuqur trek.",
    },
  ],
  paths: [
    {
      tag: "Oʻquv yoʻli",
      title: "Linux va konteyner asoslari",
      level: 1,
      description: "Kubernetesʼdan oldin bilish kerak boʻlgan hamma narsa.",
    },
    {
      tag: "Oʻquv yoʻli",
      title: "Kubernetes RBAC va tarmoq",
      level: 2,
      description: "RBAC, ServiceAccount va NetworkPolicy ketma-ket kurslarda.",
    },
    {
      tag: "Oʻquv yoʻli",
      title: "Secretlar va Vault",
      level: 2,
      description: "Kubernetes Secret cheklovlari va HashiCorp Vault integratsiyasi.",
    },
  ],
  cert: [
    {
      tag: "Sertifikatga tayyorgarlik",
      title: "CKA tayyorgarlik",
      level: 2,
      description: "Administrator imtihoni uchun amaliy mashqlar toʻplami.",
    },
    {
      tag: "Sertifikatga tayyorgarlik",
      title: "CKS tayyorgarlik",
      level: 3,
      description: "Xavfsizlik mutaxassisi imtihoni uchun mashqlar va namunaviy testlar.",
    },
    {
      tag: "Sertifikatga tayyorgarlik",
      title: "KCSA tayyorgarlik",
      level: 1,
      description: "Kubernetes xavfsizligi asoslari boʻyicha boshlangʻich sertifikat.",
    },
  ],
};
