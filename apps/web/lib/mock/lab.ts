/** Lab.dc.html — the one lab the design draws. */

/** ANSI colour for warnings in the terminal (design #FBBF24). */
const warn = (text: string) => `\x1b[38;2;251;191;36m${text}\x1b[0m`;

export type Lab = {
  course: string;
  slug: string;
  /** Breadcrumb: course code, then the lab name. */
  courseCode: string;
  name: string;
  title: string;
  description: string;
  steps: { text: string; command: string }[];
  hint: string;
  shell: {
    prompt: string;
    commands: Record<string, string>;
    history: { command: string; display?: string }[];
  };
  file: { name: string; content: string };
};

export const labs: Lab[] = [
  {
    course: "pod-security-standards",
    slug: "pod-security-03",
    courseCode: "POD-210",
    name: "Lab 03 · Privileged podni bloklash",
    title: "Privileged podni bloklang",
    description:
      "team-a namespaceʼida hozir har qanday pod ishga tushadi. Pod Security Admission yordamida uni restricted rejimga oʻtkazing.",
    steps: [
      {
        text: "Namespaceʼning joriy labelʼlarini koʻring.",
        command: "kubectl get ns team-a --show-labels",
      },
      {
        text: "restricted rejimni yoqing.",
        command: "kubectl label ns team-a pod-security.kubernetes.io/enforce=restricted",
      },
      {
        text: "Privileged pod endi rad etilishini tekshiring.",
        command: "kubectl apply -f privileged-pod.yaml -n team-a",
      },
    ],
    hint: "Namespace labelʼi: pod-security.kubernetes.io/enforce=restricted",
    shell: {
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
    },
    // Not drawn in the design: the manifest the error refers to (pod "debug", privileged).
    file: {
      name: "privileged-pod.yaml",
      content: [
        "apiVersion: v1",
        "kind: Pod",
        "metadata:",
        "  name: debug",
        "spec:",
        "  containers:",
        "    - name: debug",
        "      image: busybox:1.37.0",
        '      command: ["sleep", "3600"]',
        "      securityContext:",
        "        privileged: true",
      ].join("\n"),
    },
  },
];

export function getLab(course: string, slug: string) {
  return labs.find((lab) => lab.course === course && lab.slug === slug);
}
