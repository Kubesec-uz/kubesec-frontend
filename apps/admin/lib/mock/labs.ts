/** Lab cluster pools (AdminOverview, AdminLabs). `usage` is the drawn bar width in %. */
export type PoolStatus = "healthy" | "high";

export const labPools: { name: string; status: PoolStatus; usage: number }[] = [
  { name: "lab-pool-01", status: "healthy", usage: 40 },
  { name: "lab-pool-02", status: "healthy", usage: 40 },
  { name: "lab-pool-03", status: "high", usage: 72 },
];

export const poolTone = { healthy: "green", high: "warning" } as const;
