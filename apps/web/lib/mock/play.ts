/** Playgrounds.dc.html — /play. */

/** The design links every "start" action to its one lab screen (Lab.dc.html). */
export const playgroundLab = { course: "pod-security-standards", slug: "pod-security-03" };

export const playCtf = {
  name: "Cluster Escape",
  timeLeft: "[KUN] [SOAT]",
  rank: "[N]",
  flags: "[N] / [N]",
};

export const envTypes = [
  "Kubernetes",
  "Xavfsizlik",
  "Linux",
  "Konteyner",
  "HashiCorp",
  "CI/CD",
  "Monitoring",
  "Tarmoq",
] as const;

export type EnvType = (typeof envTypes)[number];

/** Badge colours of the design: blue, green, amber, grey, light blue, red. */
export type EnvTone = "blue" | "green" | "warning" | "muted" | "sky" | "danger";

export type PlayEnv = {
  abbr: string;
  name: string;
  description: string;
  type: EnvType;
  tone: EnvTone;
};

/** In the design's order ("Mashhurlari"). */
export const playEnvs: PlayEnv[] = [
  {
    abbr: "K8",
    name: "Kubernetes 1 node",
    description: "Mashq uchun yengil klaster",
    type: "Kubernetes",
    tone: "blue",
  },
  {
    abbr: "HA",
    name: "Kubernetes HA",
    description: "3 control-plane, etcd klasteri",
    type: "Kubernetes",
    tone: "blue",
  },
  {
    abbr: "PS",
    name: "Pod Security sinov maydoni",
    description: "PSA rejimlari bilan tayyor",
    type: "Xavfsizlik",
    tone: "green",
  },
  {
    abbr: "FA",
    name: "Falco runtime",
    description: "Falco va audit log yoqilgan",
    type: "Xavfsizlik",
    tone: "green",
  },
  {
    abbr: "TR",
    name: "Trivy + Harbor",
    description: "Image skanerlash muhiti",
    type: "Xavfsizlik",
    tone: "green",
  },
  {
    abbr: "VA",
    name: "HashiCorp Vault",
    description: "Vault + Kubernetes auth",
    type: "HashiCorp",
    tone: "warning",
  },
  {
    abbr: "UB",
    name: "Ubuntu 24.04",
    description: "Alohida Linux server",
    type: "Linux",
    tone: "muted",
  },
  {
    abbr: "RO",
    name: "Rocky Linux",
    description: "RHEL bilan mos server",
    type: "Linux",
    tone: "muted",
  },
  {
    abbr: "DK",
    name: "Docker",
    description: "Docker Engine oʻrnatilgan",
    type: "Konteyner",
    tone: "sky",
  },
  {
    abbr: "GL",
    name: "GitLab CI",
    description: "Runner bilan tayyor pipeline",
    type: "CI/CD",
    tone: "warning",
  },
  {
    abbr: "PG",
    name: "Prometheus + Grafana",
    description: "Monitoring steki",
    type: "Monitoring",
    tone: "danger",
  },
  {
    abbr: "CN",
    name: "Cilium tarmoq",
    description: "NetworkPolicy uchun CNI",
    type: "Tarmoq",
    tone: "blue",
  },
];

/** The design shows three pages; only the first has environments in it. */
export const playEnvPageCount = 3;
export const playEnvPageSize = 12;
