/** Exam.dc.html and ExamResult.dc.html — the one exam the design draws. */

/** ANSI colour for the highlighted value in the transcript (design #34D399). */
const green = (text: string) => `\x1b[38;2;52;211;153m${text}\x1b[0m`;

export type ExamQuestion = { text: string; options: string[]; hint: string };

export type Exam = {
  course: string;
  title: string;
  /** Time left, shown in the top bar. */
  timeLeft: string;
  questions: ExamQuestion[];
  /** The question the design opens on (0-based) and the answers already given. */
  current: number;
  answers: Record<number, number>;
  shell: {
    prompt: string;
    commands: Record<string, string>;
    history: { command: string }[];
  };
};

/** Questions the design does not draw: placeholders, as the design writes unknown values. */
const placeholderQuestion: ExamQuestion = {
  text: "[SAVOL]",
  options: ["[JAVOB]", "[JAVOB]", "[JAVOB]", "[JAVOB]"],
  hint: "[MASLAHAT]",
};

export const exams: Exam[] = [
  {
    course: "pod-security-standards",
    title: "Pod Security Standards — yakuniy imtihon",
    timeLeft: "[MM:SS]",
    questions: Array.from({ length: 10 }, (_, i) =>
      i === 2
        ? {
            text: "team-a namespaceʼida qaysi Pod Security darajasi yoqilgan? Terminal orqali tekshiring.",
            options: ["privileged", "baseline", "restricted", "Hech biri"],
            hint: "[MASLAHAT]",
          }
        : placeholderQuestion,
    ),
    current: 2,
    // The design marks questions 1 and 2 answered; which option was picked is not shown.
    answers: { 0: 0, 1: 0 },
    shell: {
      prompt: "student@exam:~$ ",
      commands: {
        "kubectl get ns team-a --show-labels": [
          "NAME     STATUS   AGE   LABELS",
          `team-a   Active   9m    pod-security.kubernetes.io/enforce=${green("baseline")}`,
        ].join("\n"),
      },
      history: [{ command: "kubectl get ns team-a --show-labels" }],
    },
  },
];

export function getExam(course: string) {
  return exams.find((exam) => exam.course === course);
}

export type ExamResult = {
  course: string;
  title: string;
  score: string;
  passMark: string;
  stats: { correct: string; wrong: string; time: string; kube: string };
  review: { question: string; correct: boolean }[];
};

export const examResults: ExamResult[] = [
  {
    course: "pod-security-standards",
    title: "Pod Security Standards — yakuniy imtihon",
    score: "[N]/10",
    passMark: "[N]",
    stats: { correct: "[N]", wrong: "[N]", time: "[MM:SS]", kube: "+[N]" },
    review: [
      { question: "Pod Security Admission qaysi darajada yoqiladi?", correct: true },
      { question: "restricted profil runAsNonRoot talab qiladimi?", correct: true },
      { question: "baseline profil nimalarni taqiqlaydi?", correct: false },
      { question: "warn rejimi podni bloklaydimi?", correct: true },
    ],
  },
];

export function getExamResult(course: string) {
  return examResults.find((result) => result.course === course);
}
