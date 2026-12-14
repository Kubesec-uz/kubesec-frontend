/** Community.dc.html: events, forum threads and the CTF table (placeholders kept). */

/** The design links the Telegram button to "#": the real group URL is pending. */
export const communityTelegramUrl = "#";

export const communityEvents = [
  {
    type: "meetup",
    title: "K8s Security Meetup",
    description: "Amaliy chiqishlar va networking.",
    date: "[SANA]",
    place: "Toshkent · [JOY]",
  },
  {
    type: "ctf",
    title: "Online CTF: Cluster Escape",
    description: "Jamoaviy musobaqa: zaif klasterdan bayroqlarni toping.",
    date: "[SANA]",
    place: "Onlayn",
  },
  {
    type: "workshop",
    title: "Vault + Kubernetes workshop",
    description: "Secretlarni xavfsiz boshqarish boʻyicha amaliy mashgʻulot.",
    date: "[SANA]",
    place: "Onlayn",
  },
];

export const communityThreads = [
  { title: "NetworkPolicy ishlamayapti: CNI qoʻllab-quvvatlaydimi?", tag: "#networkpolicy" },
  { title: "Trivy natijalarini GitLab CIʼda qanday bloklash mumkin?", tag: "#supply-chain" },
  { title: "CKS imtihoniga tayyorgarlik tajribasi", tag: "#cks" },
  { title: "ServiceAccount token avtomatik mountʼni oʻchirish", tag: "#rbac" },
];

export const communityBoard = [1, 2, 3, 4, 5].map((rank) => ({
  rank,
  user: "[FOYDALANUVCHI]",
  solved: "[N] / [N]",
  score: "[BALL]",
}));
