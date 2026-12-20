/**
 * The sample shell of the exam's terminal (Exam.dc.html): exams have no lab environment in the
 * API yet. It answers only the commands of the design's transcript.
 */

const green = (text: string) => `\x1b[38;2;52;211;153m${text}\x1b[0m`;

export type MockShell = {
  prompt: string;
  commands: Record<string, string>;
  history: { command: string; display?: string }[];
};

export const examShell: MockShell = {
  prompt: "student@exam:~$ ",
  commands: {
    "kubectl get ns team-a --show-labels": [
      "NAME     STATUS   AGE   LABELS",
      `team-a   Active   9m    pod-security.kubernetes.io/enforce=${green("baseline")}`,
    ].join("\n"),
  },
  history: [{ command: "kubectl get ns team-a --show-labels" }],
};
