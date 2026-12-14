import type { CourseStatus } from "./courses";

/**
 * Admin /exams list (design gap, agreed): columns from the AdminExams builder. Only the POD-210
 * final exam is designed; the other rows keep placeholders.
 */
export const adminExams: {
  id: string;
  title: string;
  course: string;
  questions: string;
  passMark: string;
  status: CourseStatus;
}[] = [
  {
    id: "pod-210-final",
    title: "POD-210 yakuniy imtihoni",
    course: "POD-210",
    questions: "[N]",
    passMark: "[N] / 10",
    status: "published",
  },
  {
    id: "k8s-101-final",
    title: "[IMTIHON]",
    course: "K8S-101",
    questions: "[N]",
    passMark: "[N] / 10",
    status: "draft",
  },
  {
    id: "cks-400-final",
    title: "[IMTIHON]",
    course: "CKS-400",
    questions: "[N]",
    passMark: "[N] / 10",
    status: "review",
  },
];

/** AdminExams.dc.html: the one designed builder. */
export const examBuilder = {
  id: "pod-210-final",
  title: "POD-210 yakuniy imtihoni",
  /** The learner exam ("Oldindan koʻrish"). */
  publicPath: "/learn/pod-security-standards/exam",
  settings: { timeLimit: "[N] daqiqa", passMark: "[N] / 10", attempts: "[N]" },
  question: {
    number: 3,
    text: "Qaysi Pod Security profili privileged konteynerlarni va hostPath ulanishlarini taqiqlaydi, lekin root foydalanuvchiga ruxsat beradi?",
    options: ["privileged", "baseline", "restricted", "Hech biri"],
    correct: 1,
  },
};
