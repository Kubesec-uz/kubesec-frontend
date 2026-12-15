/**
 * Sample shells for the lab and exam terminals (Lab.dc.html, Exam.dc.html) until the lab
 * orchestrator exists. They answer only the commands of the design's transcripts.
 */

const warn = (text: string) => `\x1b[38;2;251;191;36m${text}\x1b[0m`;
const green = (text: string) => `\x1b[38;2;52;211;153m${text}\x1b[0m`;

export type MockShell = {
  prompt: string;
  commands: Record<string, string>;
  history: { command: string; display?: string }[];
};

export const labShell: MockShell = {
  prompt: "student@lab:~$ ",
  // Outputs end with a blank line, as in the design's transcript.
  commands: {
    "kubectl get ns team-a --show-labels": [
      "NAME     STATUS   AGE   LABELS",
      "team-a   Active   2m    kubernetes.io/metadata.name=team-a",
      "",
    ].join("\n"),
    "kubectl label ns team-a pod-security.kubernetes.io/enforce=restricted": [
      "namespace/team-a labeled",
      "",
    ].join("\n"),
    "kubectl apply -f privileged-pod.yaml -n team-a": [
      warn(`Error from server (Forbidden): pods "debug" is forbidden:`),
      warn(`violates PodSecurity "restricted:latest": privileged`),
      "",
    ].join("\n"),
  },
  // The design opens on these three commands already run.
  history: [
    { command: "kubectl get ns team-a --show-labels" },
    {
      command: "kubectl label ns team-a pod-security.kubernetes.io/enforce=restricted",
      display: "kubectl label ns team-a \\\n    pod-security.kubernetes.io/enforce=restricted",
    },
    { command: "kubectl apply -f privileged-pod.yaml -n team-a" },
  ],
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
