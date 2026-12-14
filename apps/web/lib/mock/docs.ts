/**
 * Tutorials (Docs.dc.html). Only "Pod nima?" has designed content; the other sidebar
 * entries have no page yet (design gap, docs/decisions.md).
 */

export type DocLink = { slug: string; label: string };
export type DocGroup = { slug: string; title: string; items: DocLink[] };

export const docGroups: DocGroup[] = [
  {
    slug: "kubernetes-asoslari",
    title: "Kubernetes asoslari",
    items: [
      { slug: "konteyner-va-image", label: "Konteyner va image" },
      { slug: "pod-nima", label: "Pod nima?" },
      { slug: "deployment", label: "Deployment" },
      { slug: "service", label: "Service" },
      { slug: "namespace", label: "Namespace" },
    ],
  },
  {
    slug: "xavfsizlik",
    title: "Xavfsizlik",
    items: [
      { slug: "rbac", label: "RBAC" },
      { slug: "networkpolicy", label: "NetworkPolicy" },
      { slug: "pod-security", label: "Pod Security" },
      { slug: "secretlar", label: "Secretlar" },
    ],
  },
  {
    slug: "devops",
    title: "DevOps",
    items: [
      { slug: "linux-buyruqlari", label: "Linux buyruqlari" },
      { slug: "git", label: "Git" },
      { slug: "ci-cd", label: "CI/CD" },
      { slug: "docker", label: "Docker" },
    ],
  },
];

/** Inline text: plain strings, `code` spans and links. */
export type Inline = string | { code: string } | { text: string; href: string };

export type DocBlock =
  | { type: "h2"; id: string; text: string }
  | { type: "p"; content: Inline[] }
  | { type: "code"; text: string }
  | { type: "callout"; content: Inline[] };

export type DocPage = {
  group: string;
  slug: string;
  title: string;
  lead: string;
  blocks: DocBlock[];
};

export const docPages: DocPage[] = [
  {
    group: "kubernetes-asoslari",
    slug: "pod-nima",
    title: "Pod nima?",
    lead: "Pod — Kubernetesʼdagi eng kichik ishga tushiriladigan birlik. U bir yoki bir nechta konteynerni umumiy tarmoq va diskka ega holda birlashtiradi.",
    blocks: [
      { type: "h2", id: "tuzilish", text: "Oddiy Pod manifesti" },
      {
        type: "code",
        text: [
          "apiVersion: v1",
          "kind: Pod",
          "metadata:",
          "  name: web",
          "spec:",
          "  containers:",
          "  - name: nginx",
          "    image: nginx:1.27",
          "    ports:",
          "    - containerPort: 80",
        ].join("\n"),
      },
      { type: "h2", id: "xavfsizlik", text: "Xavfsizlik nuqtai nazaridan" },
      {
        type: "p",
        content: [
          "Yuqoridagi pod root foydalanuvchi sifatida ishga tushadi va hech qanday cheklovga ega emas. Keyingi darsda ",
          { code: "securityContext" },
          " yordamida uni qanday himoyalashni koʻramiz.",
        ],
      },
      {
        type: "callout",
        content: [
          "Amaliyot: bu mavzu boʻyicha labʼni ",
          { text: "shu yerda", href: "/learn/pod-security-standards/lab/pod-security-03" },
          " sinab koʻring.",
        ],
      },
    ],
  },
];

export function getDocPage(group: string, slug: string) {
  return docPages.find((page) => page.group === group && page.slug === slug);
}

/** Previous and next entries in sidebar order. */
export function getDocNeighbours(group: string, slug: string) {
  const flat = docGroups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.slug })));
  const i = flat.findIndex((item) => item.group === group && item.slug === slug);
  return { prev: i > 0 ? flat[i - 1] : undefined, next: i >= 0 ? flat[i + 1] : undefined };
}

export const docHref = (group: string, slug: string) => `/docs/${group}/${slug}`;
