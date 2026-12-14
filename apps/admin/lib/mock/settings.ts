/** AdminSettings.dc.html */
export const platformSettings = { name: "KubeSec.uz", supportEmail: "[EMAIL]" };

export const roles: { name: string; permissions: string; members: string }[] = [
  { name: "Super admin", permissions: "Hammasi", members: "[N]" },
  { name: "Kontent muharriri", permissions: "Kurslar, maqolalar, imtihonlar", members: "[N]" },
  { name: "Lab operatori", permissions: "Lablar va klasterlar", members: "[N]" },
  { name: "Qoʻllab-quvvatlash", permissions: "Foydalanuvchilar (faqat oʻqish)", members: "[N]" },
];

export const integrations: { key: string; label: string; enabled: boolean }[] = [
  { key: "payme", label: "Payme", enabled: true },
  { key: "click", label: "Click", enabled: true },
  { key: "telegram", label: "Telegram bot", enabled: true },
  { key: "github", label: "GitHub OAuth", enabled: true },
  { key: "smtp", label: "Email (SMTP)", enabled: false },
];

export const securityOptions: { key: string; label: string; enabled: boolean }[] = [
  { key: "admin2fa", label: "Adminlar uchun 2FA majburiy", enabled: true },
  { key: "auditLog", label: "Audit log (barcha admin amallari)", enabled: true },
  { key: "ipAllowlist", label: "IP boʻyicha cheklash", enabled: false },
];
