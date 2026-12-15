/** Lab cluster pools (AdminOverview, AdminLabs). `usage` is the drawn bar width in %. */
export type PoolStatus = "healthy" | "high";

export const labPools: { name: string; status: PoolStatus; usage: number }[] = [
  { name: "lab-pool-01", status: "healthy", usage: 40 },
  { name: "lab-pool-02", status: "healthy", usage: 40 },
  { name: "lab-pool-03", status: "high", usage: 72 },
];

export const poolTone = { healthy: "green", high: "warning" } as const;

/** AdminLabs.dc.html: the line under each pool. */
export const poolCapacity = "[N]/[N] sessiya · Kubernetes [VERSIYA]";

export type TemplateStatus = "active" | "testing" | "disabled";

export const labTemplates: {
  title: string;
  course: string;
  manifest: string;
  avgTime: string;
  success: string;
  status: TemplateStatus;
}[] = [
  {
    title: "Lab 01: rootʼni taqiqlash",
    course: "POD-210",
    manifest: "pod-sec-01",
    avgTime: "[MM] daq",
    success: "[N]%",
    status: "active",
  },
  {
    title: "Lab 03: privileged podni bloklash",
    course: "POD-210",
    manifest: "pod-sec-03",
    avgTime: "[MM] daq",
    success: "[N]%",
    status: "active",
  },
  {
    title: "NetworkPolicy default-deny",
    course: "NET-201",
    manifest: "netpol-01",
    avgTime: "[MM] daq",
    success: "[N]%",
    status: "testing",
  },
  {
    title: "Falco qoidasi yozish",
    course: "RUN-301",
    manifest: "falco-01",
    avgTime: "[MM] daq",
    success: "[N]%",
    status: "disabled",
  },
];

export const templateTone = { active: "green", testing: "warning", disabled: "muted" } as const;

export const labSessions: { id: string; label: string }[] = [
  { id: "s1", label: "[FOYDALANUVCHI] · Lab 03 · [MM:SS]" },
  { id: "s2", label: "[FOYDALANUVCHI] · Lab 03 · [MM:SS]" },
  { id: "s3", label: "[FOYDALANUVCHI] · Lab 03 · [MM:SS]" },
];

/** "+ Yangi lab shabloni" leads nowhere until lab templates have an API. */
export const missingTarget = "#";
