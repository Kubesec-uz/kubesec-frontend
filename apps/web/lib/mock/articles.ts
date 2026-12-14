/**
 * Blog (Articles.dc.html, ArticleDetail.dc.html). Only the featured article has a designed
 * detail page; the other cards have no page yet (design gap, docs/decisions.md).
 */

export const articleTags = ["#kubernetes", "#security", "#devops"] as const;
export type ArticleTag = (typeof articleTags)[number];

export type ArticleCard = {
  slug: string;
  tag: ArticleTag;
  title: string;
  excerpt: string;
  /** Placeholder byline values, kept as designed. */
  author: string;
  date: string;
};

export type ArticleBlock =
  { type: "h2"; text: string } | { type: "p"; text: string } | { type: "code"; text: string };

export type Article = ArticleCard & {
  readMinutes: string;
  blocks: ArticleBlock[];
  comments: { user: string; date: string; text: string }[];
};

export const featuredArticle: Article = {
  slug: "klasterdagi-5-ta-xato-sozlama",
  tag: "#security",
  title: "Kubernetes klasteringizdagi 5 ta keng tarqalgan xato sozlama",
  excerpt:
    "Privileged podlar, ochiq dashboard, ortiqcha RBAC huquqlari va boshqalar — ularni qanday topish va tuzatish mumkin.",
  author: "[MUALLIF]",
  date: "[SANA]",
  readMinutes: "[N]",
  blocks: [
    { type: "h2", text: "1. Privileged podlar" },
    {
      type: "p",
      text: "privileged: true boʻlgan konteyner host tizimiga deyarli toʻliq kirish huquqiga ega. Bunday podlarni topish va restricted profil bilan bloklash kerak.",
    },
    {
      type: "code",
      text: "kubectl label ns team-a \\\n  pod-security.kubernetes.io/enforce=restricted",
    },
  ],
  comments: [
    { user: "[FOYDALANUVCHI]", date: "[SANA]", text: "[Izoh matni]" },
    { user: "[FOYDALANUVCHI]", date: "[SANA]", text: "[Izoh matni]" },
  ],
};

const byline = { author: "[MUALLIF]", date: "[SANA]" };

export const articleCards: ArticleCard[] = [
  {
    slug: "rbac-eng-kam-huquq",
    ...byline,
    tag: "#security",
    title: "RBAC: eng kam huquq tamoyilini amalda qoʻllash",
    excerpt: "Role va ClusterRole farqi, keng tarqalgan xatolar.",
  },
  {
    slug: "gitlab-ci-trivy",
    ...byline,
    tag: "#devops",
    title: "GitLab CIʼda Trivy bilan image skanerlash",
    excerpt: "Pipelineʼga zaiflik tekshiruvini qoʻshish bosqichma-bosqich.",
  },
  {
    slug: "networkpolicy-ishlamasa",
    ...byline,
    tag: "#kubernetes",
    title: "NetworkPolicy ishlamasa nimani tekshirish kerak",
    excerpt: "CNI qoʻllab-quvvatlashi va default-deny.",
  },
  {
    slug: "vault-agent-injector",
    ...byline,
    tag: "#security",
    title: "Vault Agent Injector bilan secretlar",
    excerpt: "Secretlarni pod ichiga xavfsiz yetkazish.",
  },
  {
    slug: "argocd-gitops",
    ...byline,
    tag: "#devops",
    title: "ArgoCD bilan GitOps: birinchi qadamlar",
    excerpt: "Repo tuzilishi va avtomatik sinxronizatsiya.",
  },
  {
    slug: "falco-qoidalari",
    ...byline,
    tag: "#kubernetes",
    title: "Falco qoidalarini yozish",
    excerpt: "Shubhali syscallʼlarni aniqlash misollari.",
  },
];

export const articles: Article[] = [featuredArticle];

export function getArticle(slug: string) {
  return articles.find((article) => article.slug === slug);
}
