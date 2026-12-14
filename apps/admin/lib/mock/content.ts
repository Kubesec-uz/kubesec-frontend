/** AdminContent.dc.html */
export type ArticleStatus = "published" | "scheduled" | "draft";

export const adminArticles: {
  title: string;
  tag: string;
  author: string;
  status: ArticleStatus;
  views: string;
  date: string;
}[] = [
  {
    title: "5 ta keng tarqalgan xato sozlama",
    tag: "#security",
    author: "[MUALLIF]",
    status: "published",
    views: "[N]",
    date: "[SANA]",
  },
  {
    title: "ArgoCD bilan GitOps",
    tag: "#devops",
    author: "[MUALLIF]",
    status: "scheduled",
    views: "—",
    date: "[SANA]",
  },
  {
    title: "Falco qoidalarini yozish",
    tag: "#kubernetes",
    author: "[MUALLIF]",
    status: "draft",
    views: "—",
    date: "[SANA]",
  },
];

export const articleStatusTone = { published: "green", scheduled: "blue", draft: "muted" } as const;
