/** AdminCourses.dc.html */
export type CourseLevel = "beginner" | "intermediate" | "advanced";
export type CourseStatus = "published" | "draft" | "review";

export type AdminCourse = {
  id: string;
  title: string;
  code: string;
  level: CourseLevel;
  students: string;
  status: CourseStatus;
  updated: string;
};

export const adminCourses: AdminCourse[] = [
  {
    id: "k8s-101",
    title: "Kubernetes xavfsizlik asoslari",
    code: "K8S-101",
    level: "beginner",
    students: "[N]",
    status: "published",
    updated: "[SANA]",
  },
  {
    id: "pod-210",
    title: "Pod Security Standards",
    code: "POD-210",
    level: "intermediate",
    students: "[N]",
    status: "published",
    updated: "[SANA]",
  },
  {
    id: "sec-230",
    title: "Vault bilan secretlar",
    code: "SEC-230",
    level: "intermediate",
    students: "[N]",
    status: "draft",
    updated: "[SANA]",
  },
  {
    id: "cks-400",
    title: "CKS imtihoniga tayyorgarlik",
    code: "CKS-400",
    level: "advanced",
    students: "[N]",
    status: "review",
    updated: "[SANA]",
  },
];

export const levelTone = {
  beginner: "green",
  intermediate: "warning",
  advanced: "danger",
} as const;
export const courseStatusTone = { published: "green", draft: "muted", review: "blue" } as const;
