/** Notifications.dc.html — /notifications. */

export type NotificationTone = "blue" | "green" | "warning" | "muted";

export type LearnerNotification = {
  id: string;
  title: string;
  description: string;
  date: string;
  tone: NotificationTone;
  unread: boolean;
};

export const unreadCount = "[N]";

export const notifications: LearnerNotification[] = [
  {
    id: "lab-passed",
    title: "Lab 03 tekshiruvdan oʻtdi",
    description: "+[N] KUBE olindi",
    date: "[SANA]",
    tone: "green",
    unread: true,
  },
  {
    id: "new-course",
    title: "Yangi kurs: Runtime himoya va Falco",
    description: "Kurslar boʻlimida mavjud",
    date: "[SANA]",
    tone: "blue",
    unread: true,
  },
  {
    id: "exam-reminder",
    title: "Imtihon eslatmasi",
    description: "POD-210 yakuniy imtihoni [SANA] gacha",
    date: "[SANA]",
    tone: "warning",
    unread: false,
  },
  {
    id: "forum-reply",
    title: "Forumda javob",
    description: "[FOYDALANUVCHI] savolingizga javob berdi",
    date: "[SANA]",
    tone: "muted",
    unread: false,
  },
];
