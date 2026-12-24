import type { Schemas } from "@kubesec/api-client";
import { COURSE, COURSE_TITLE, modules } from "./course.ts";
import { UZBEK, id, notFound, page, type router } from "./http.ts";

/** Public content, with the copy of the design (Courses, Docs, Articles, Pricing, Community). */

const course = (
  n: number,
  slug: string,
  code: string,
  title: string,
  level: number,
  cover: Schemas["Cover"],
  description: string,
  more: Partial<Schemas["CourseCard"]> = {},
): Schemas["CourseCard"] => ({
  id: id(0x100 + n),
  slug,
  code,
  title,
  level,
  cover,
  description,
  tag: "practical",
  plan: "pro",
  author: "[MUALLIF]",
  videoSeconds: 5400,
  ...UZBEK,
  ...more,
});

export const courses: Schemas["CourseCard"][] = [
  course(
    1,
    "kubernetes-xavfsizlik-asoslari",
    "K8S-101",
    "Kubernetes xavfsizlik asoslari",
    1,
    "navy",
    "Klaster arxitekturasi, hujum yuzasi va 4C modeli.",
    { plan: "free" },
  ),
  course(
    2,
    COURSE,
    "POD-210",
    COURSE_TITLE,
    2,
    "blue",
    "securityContext, restricted profil va admission nazorati.",
  ),
  course(
    3,
    "networkpolicy-amalda",
    "NET-201",
    "NetworkPolicy amalda",
    2,
    "cyan",
    "Default-deny, namespace izolyatsiyasi va egress nazorati.",
  ),
  course(
    4,
    "supply-chain-xavfsizligi",
    "SUP-220",
    "Supply chain xavfsizligi",
    2,
    "green",
    "Trivy skanerlash, image imzolash va Harbor siyosatlari.",
    { tag: "new" },
  ),
  course(
    5,
    "vault-bilan-secretlar",
    "SEC-230",
    "Vault bilan secretlar",
    2,
    "amber",
    "Vault Agent Injector va dinamik secretlar.",
  ),
  course(
    6,
    "cks-imtihoniga-tayyorgarlik",
    "CKS-400",
    "CKS imtihoniga tayyorgarlik",
    3,
    "rust",
    "Imtihon formatidagi mashqlar va vaqt boshqaruvi.",
    { tag: "cert-prep" },
  ),
];

const detail: Schemas["CourseDetail"] = {
  id: id(0x102),
  ...UZBEK,
  slug: COURSE,
  code: "POD-210",
  title: COURSE_TITLE,
  level: 2,
  tag: "practical",
  plan: "pro",
  cover: "blue",
  topics: ["Kubernetes", "Xavfsizlik", "DevSecOps", "CKS"],
  summary:
    "Podlarni xavfsiz sozlash: securityContext, baseline va restricted profillar, Pod Security Admission va ularni haqiqiy klasterda tekshirish.",
  description:
    "Bu kurs Kubernetesʼda ishlaydigan ilovalarni pod darajasida himoyalashni oʻrgatadi. Har bir mavzu brauzerdagi haqiqiy klasterda bajariladigan lab bilan mustahkamlanadi.",
  authors: [
    { name: "[MUALLIF]", role: "[LAVOZIM]" },
    { name: "[MUALLIF]", role: "[LAVOZIM]" },
  ],
  outcomes: [
    "Kubernetes hujum yuzasini tushunish",
    "securityContext bilan podlarni qattiqlashtirish",
    "Pod Security Admission rejimlarini qoʻllash",
    "Namespace darajasidagi siyosatlarni loyihalash",
    "Xavfli sozlamalarni avtomatik aniqlash",
    "Siyosatlarni CI/CD jarayoniga ulash",
  ],
  hasCertificate: true,
  modules,
  stats: { modules: 3, lessons: 10, labs: 3, quizzes: 1, videoSeconds: 2002 },
};

let pathNumber = 0;
const path = (
  kind: Schemas["PathKind"],
  slug: string,
  title: string,
  level: number,
  description: string,
): Schemas["PathCard"] => ({
  id: id(0x200 + ++pathNumber),
  kind,
  slug,
  title,
  level,
  description,
  courseSlug: null,
});
const paths = [
  path(
    "career",
    "devsecops-muhandisi",
    "DevSecOps muhandisi",
    2,
    "CI/CD xavfsizligi, image skanerlash va siyosatlar — noldan ishga tayyor darajagacha.",
  ),
  path(
    "career",
    "kubernetes-administratori",
    "Kubernetes administratori",
    2,
    "Klasterni oʻrnatish, boshqarish va himoyalash boʻyicha toʻliq trek.",
  ),
  path(
    "path",
    "linux-va-konteyner",
    "Linux va konteyner asoslari",
    1,
    "Kubernetesʼdan oldin bilish kerak boʻlgan hamma narsa.",
  ),
  path(
    "cert",
    "cks",
    "CKS tayyorgarlik",
    3,
    "Xavfsizlik mutaxassisi imtihoni uchun mashqlar va namunaviy testlar.",
  ),
];

const GROUP = "kubernetes-asoslari";
type DocGroup = { slug: string; title: string; items: Schemas["DocItem"][] };
const groups: DocGroup[] = [
  {
    slug: GROUP,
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

/** The tree of `GET /docs`: a section per group, with the step 19 fields next to it (D-244). */
const docGroups: Schemas["DocTreeNode"][] = groups.map((group, g) => ({
  id: id(0x2100 + g * 0x10),
  kind: "section",
  title: group.title,
  label: group.title,
  slug: group.slug,
  path: null,
  items: group.items,
  children: group.items.map((item, i) => ({
    id: id(0x2101 + g * 0x10 + i),
    kind: "page",
    title: item.label,
    label: item.label,
    slug: item.slug,
    path: `${group.slug}/${item.slug}`,
    items: [],
    children: [],
  })),
}));

/** The new view of a page (`GET /docs/page`), which the old route also carries in `page`. */
const docPageView = (
  group: string,
  slug: string,
  title: string,
  summary: string,
): Schemas["DocPageView"] => {
  const path = `${group}/${slug}`;
  const node = docGroups
    .flatMap((section) => section.children)
    .find((child) => child.path === path);
  return {
    id: node?.id ?? id(0x21ff),
    path,
    canonicalPath: path,
    redirectTo: null,
    ...UZBEK,
    title,
    summary,
    blocks: [],
    updatedAt: "2026-12-01T09:00:00Z",
    commentKey: path,
    previous: null,
    next: null,
    alternates: { uz: path, ru: path, en: path },
  };
};

const podDoc: Schemas["DocPage"] = {
  group: GROUP,
  slug: "pod-nima",
  title: "Pod nima?",
  lead: "Pod — Kubernetesʼdagi eng kichik ishga tushiriladigan birlik. U bir yoki bir nechta konteynerni umumiy tarmoq va diskka ega holda birlashtiradi.",
  prev: { group: GROUP, slug: "konteyner-va-image", label: "Konteyner va image" },
  next: { group: GROUP, slug: "deployment", label: "Deployment" },
  page: docPageView(GROUP, "pod-nima", "Pod nima?", "[MATN]"),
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
        { text: "shu yerda", href: `/learn/${COURSE}/lab/pod-security-03` },
        " sinab koʻring.",
      ],
    },
  ],
};

const article = (
  slug: string,
  tag: Schemas["ArticleTag"],
  title: string,
  excerpt: string,
): Schemas["ArticleCard"] => ({
  slug,
  tag,
  title,
  excerpt,
  authorName: "[MUALLIF]",
  publishedAt: "2026-12-01T09:00:00Z",
});
const articles = [
  article(
    "klasterdagi-5-ta-xato-sozlama",
    "security",
    "Kubernetes klasteringizdagi 5 ta keng tarqalgan xato sozlama",
    "Privileged podlar, ochiq dashboard, ortiqcha RBAC huquqlari va boshqalar — ularni qanday topish va tuzatish mumkin.",
  ),
  article(
    "rbac-eng-kam-huquq",
    "security",
    "RBAC: eng kam huquq tamoyilini amalda qoʻllash",
    "Role va ClusterRole farqi, keng tarqalgan xatolar.",
  ),
  article(
    "gitlab-ci-trivy",
    "devops",
    "GitLab CIʼda Trivy bilan image skanerlash",
    "Pipelineʼga zaiflik tekshiruvini qoʻshish bosqichma-bosqich.",
  ),
  article(
    "networkpolicy-ishlamasa",
    "kubernetes",
    "NetworkPolicy ishlamasa nimani tekshirish kerak",
    "CNI qoʻllab-quvvatlashi va default-deny.",
  ),
];

const plans: Schemas["PlanCard"][] = [
  {
    code: "free",
    name: "Bepul",
    features: [
      "Kirish kurslari",
      "Barcha darsliklar va maqolalar",
      "[N] ta amaliy lab",
      "Hamjamiyat va forum",
    ],
    prices: [],
  },
  {
    code: "pro",
    name: "Pro",
    features: [
      "Barcha kurslar",
      "Cheksiz labʼlar",
      "Imtihonlar va sertifikatlar",
      "CTF musobaqalarda ishtirok",
      "CKS tayyorgarlik toʻplami",
    ],
    // One and two sum: prices are not decided yet.
    prices: [
      { period: "monthly", amountTiyin: 100 },
      { period: "yearly", amountTiyin: 200 },
    ],
  },
  {
    code: "team",
    name: "Jamoa",
    features: [
      "Proʼdagi hamma narsa",
      "Jamoa paneli va hisobotlar",
      "Xodimlar progressini kuzatish",
      "Shaxsiy lab muhiti",
    ],
    prices: [],
  },
];

const events: Schemas["CommunityEvent"][] = [
  {
    id: id(0x301),
    kind: "meetup",
    title: "K8s Security Meetup",
    description: "Amaliy chiqishlar va networking.",
    startsAt: "2027-02-10T13:00:00Z",
    place: "Toshkent · [JOY]",
  },
  {
    id: id(0x302),
    kind: "ctf",
    title: "Online CTF: Cluster Escape",
    description: "Jamoaviy musobaqa: zaif klasterdan bayroqlarni toping.",
    startsAt: "2027-02-20T13:00:00Z",
    place: "Onlayn",
  },
];

/** The board's other learners. */
export const board = [900, 750, 600, 450].map((kube, i) => ({
  userId: id(0x401 + i),
  displayName: i === 3 ? null : "[FOYDALANUVCHI]",
  kube,
  rank: i + 1,
  isMe: false,
}));

export function catalog({ get }: ReturnType<typeof router>) {
  get("/api/v1/courses", ({ query }) =>
    page(query.get("featured") ? courses.slice(0, Number(query.get("limit") ?? 5)) : courses),
  );
  get("/api/v1/courses/{slug}", ({ params }) => {
    if (params.slug !== COURSE) throw notFound();
    return detail;
  });
  get("/api/v1/paths", () => paths);
  get("/api/v1/docs", () => docGroups);
  get("/api/v1/docs/{group}/{slug}", ({ params }) => {
    const group = groups.find(({ slug }) => slug === params.group);
    const item = group?.items.find(({ slug }) => slug === params.slug);
    if (!group || !item) throw notFound();
    // Only "Pod nima?" has text in the design.
    if (item.slug === podDoc.slug) return podDoc;
    return {
      group: group.slug,
      slug: item.slug,
      title: item.label,
      lead: "[MATN]",
      blocks: [],
      page: docPageView(group.slug, item.slug, item.label, "[MATN]"),
    };
  });
  get("/api/v1/articles", () => page(articles));
  get("/api/v1/articles/{slug}", ({ params }) => {
    const card = articles.find(({ slug }) => slug === params.slug);
    if (!card) throw notFound();
    return {
      ...card,
      readMinutes: 4,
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
    };
  });
  get("/api/v1/plans", () => plans);
  get("/api/v1/events", () => events);
  get("/api/v1/certificates/verify/{code}", ({ params }) => {
    if (params.code !== "KS-E2E1-TEST") throw notFound();
    return {
      code: params.code,
      courseTitle: "RBAC va ServiceAccount",
      holderName: "[ISM FAMILIYA]",
      issuedAt: "2026-11-20T09:00:00Z",
      valid: true,
    };
  });
}
