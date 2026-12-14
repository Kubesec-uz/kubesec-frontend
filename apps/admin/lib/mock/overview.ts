/** AdminOverview.dc.html */
export const overviewStats: {
  key: "users" | "subscriptions" | "revenue" | "labSessions";
  value: string;
  delta: boolean;
}[] = [
  { key: "users", value: "[N]", delta: true },
  { key: "subscriptions", value: "[N]", delta: true },
  { key: "revenue", value: "[NARX]", delta: true },
  { key: "labSessions", value: "[N]", delta: false },
];

/** Bar heights (px of 180) as drawn: the chart is a sample until analytics exist ("Namuna grafik"). */
export const signupBars = [60, 90, 75, 120, 110, 140, 130, 165, 150, 170, 160, 180];

export type EventType = "payment" | "lab" | "content";

export const recentEvents: { text: string; type: EventType; time: string }[] = [
  { text: "[FOYDALANUVCHI] Pro obunasini oldi", type: "payment", time: "[VAQT]" },
  { text: "Lab 03: [N] ta muvaffaqiyatsiz urinish", type: "lab", time: "[VAQT]" },
  { text: "Yangi maqola nashr qilindi", type: "content", time: "[VAQT]" },
];

export const eventTone = { payment: "green", lab: "warning", content: "blue" } as const;
