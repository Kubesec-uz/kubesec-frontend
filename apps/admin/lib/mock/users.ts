/** AdminUsers.dc.html */
export type Plan = "pro" | "free" | "team";
export type UserStatus = "active" | "blocked" | "invited";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  plan: Plan;
  status: UserStatus;
  registered: string;
};

export const adminUsers: AdminUser[] = [
  {
    id: "u1",
    name: "[ISM FAMILIYA]",
    email: "[EMAIL]",
    plan: "pro",
    status: "active",
    registered: "[SANA]",
  },
  {
    id: "u2",
    name: "[ISM FAMILIYA]",
    email: "[EMAIL]",
    plan: "free",
    status: "active",
    registered: "[SANA]",
  },
  {
    id: "u3",
    name: "[ISM FAMILIYA]",
    email: "[EMAIL]",
    plan: "team",
    status: "active",
    registered: "[SANA]",
  },
  {
    id: "u4",
    name: "[ISM FAMILIYA]",
    email: "[EMAIL]",
    plan: "free",
    status: "blocked",
    registered: "[SANA]",
  },
  {
    id: "u5",
    name: "[ISM FAMILIYA]",
    email: "[EMAIL]",
    plan: "pro",
    status: "invited",
    registered: "[SANA]",
  },
];

export const planTone = { pro: "blue", free: "muted", team: "blue" } as const;
export const userStatusTone = { active: "green", blocked: "danger", invited: "warning" } as const;
