/** AdminPayments.dc.html */
export const paymentStats: {
  key: "revenue" | "subscriptions" | "cancelled" | "refunded";
  value: string;
}[] = [
  { key: "revenue", value: "[NARX]" },
  { key: "subscriptions", value: "[N]" },
  { key: "cancelled", value: "[N]" },
  { key: "refunded", value: "[N]" },
];

export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";

export const payments: {
  id: string;
  user: string;
  plan: string;
  method: string;
  amount: string;
  status: PaymentStatus;
}[] = [
  {
    id: "#[ID]",
    user: "[ISM]",
    plan: "Pro · oylik",
    method: "Payme",
    amount: "[NARX]",
    status: "paid",
  },
  {
    id: "#[ID]",
    user: "[ISM]",
    plan: "Pro · yillik",
    method: "Click",
    amount: "[NARX]",
    status: "paid",
  },
  {
    id: "#[ID]",
    user: "[ISM]",
    plan: "Jamoa",
    method: "Uzcard",
    amount: "[NARX]",
    status: "pending",
  },
  {
    id: "#[ID]",
    user: "[ISM]",
    plan: "Pro · oylik",
    method: "Humo",
    amount: "[NARX]",
    status: "failed",
  },
  {
    id: "#[ID]",
    user: "[ISM]",
    plan: "Pro · oylik",
    method: "Payme",
    amount: "[NARX]",
    status: "refunded",
  },
];

export const paymentTone = {
  paid: "green",
  pending: "warning",
  failed: "danger",
  refunded: "muted",
} as const;
