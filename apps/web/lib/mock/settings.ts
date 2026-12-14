/** Settings.dc.html — /settings. */

export const accountSettings = {
  name: "[ISM FAMILIYA]",
  email: "[EMAIL]",
  role: "DevOps muhandisi",
  github: "github.com/[USER]",
  passwordChanged: "[SANA]",
  sessions: "[N]",
  plan: "Pro",
  nextPayment: "[SANA]",
  price: "[NARX]",
  /** No payments history screen yet: "#" (agreed for missing targets). */
  paymentsUrl: "#",
};

/** The design's initial switch positions. */
export const notificationPrefs = [
  { key: "courses", on: true },
  { key: "reminders", on: true },
  { key: "community", on: false },
] as const;
