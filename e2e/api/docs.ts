import type { Schemas } from "@kubesec/api-client";
import { locales, type Locale } from "@kubesec/i18n";
import { COURSE } from "./course.ts";
import { Fail, id, notFound, type router } from "./http.ts";
import { sampleBlocks, words } from "./reading.ts";

/**
 * The docs of step 21 (backend D-243, D-244, D-246): a tree of up to four levels, a page's text
 * and address per language, the addresses a page had before, its published revisions and the
 * search. Titles are the Docs board's; the other texts are placeholders.
 */
type Block = Schemas["PageBlock"];
type Text = { title: string; slug?: string; summary: string; blocks: Block[] };
type PageSpec = {
  kind: "page";
  id: string;
  /** `group/slug` of a page that existed before step 21, as its comments are kept under. */
  commentKey: string;
  /** Uzbek always; another language only where the page is translated. */
  texts: { uz: Text & { slug: string } } & Partial<Record<"ru" | "en", Text>>;
  /** Addresses the page had before, per language. */
  oldPaths?: Partial<Record<Locale, string[]>>;
  revisions: number;
};
type SectionSpec = {
  kind: "section";
  id: string;
  names: { uz: { title: string; slug: string } } & Partial<
    Record<"ru" | "en", { title: string; slug: string }>
  >;
  children: Spec[];
};
type Spec = PageSpec | SectionSpec;

let n = 0x2100;
const page = (
  group: string,
  slug: string,
  title: string,
  more: Partial<Pick<PageSpec, "texts" | "oldPaths" | "revisions">> & { uz?: Partial<Text> } = {},
): PageSpec => ({
  kind: "page",
  id: id(++n),
  commentKey: `${group}/${slug}`,
  texts: {
    uz: { title, slug, summary: "[MATN]", blocks: [], ...more.uz },
    ...more.texts,
  } as PageSpec["texts"],
  oldPaths: more.oldPaths,
  revisions: more.revisions ?? 1,
});
const section = (
  slug: string,
  title: string,
  children: Spec[],
  more: SectionSpec["names"] | object = {},
): SectionSpec => ({
  kind: "section",
  id: id(++n),
  names: { uz: { title, slug }, ...more },
  children,
});

const GROUP = "kubernetes-asoslari";

/** Docs.dc.html: the page the board draws, in the new blocks. */
const podBlocks = (text: {
  manifest: string;
  security: string;
  body: Schemas["PageInline"][];
  note: Schemas["PageInline"][];
}): Block[] => [
  { type: "heading", level: 2, id: "tuzilish", text: text.manifest },
  {
    type: "code",
    language: "yaml",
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
  { type: "heading", level: 2, id: "xavfsizlik", text: text.security },
  { type: "richText", nodes: [{ kind: "p", content: text.body }] },
  { type: "callout", variant: "note", nodes: [{ kind: "p", content: text.note }] },
];

const labHref = `/learn/${COURSE}/lab/pod-security-03`;

const tree: SectionSpec[] = [
  section(
    GROUP,
    "Kubernetes asoslari",
    [
      page(GROUP, "konteyner-va-image", "Konteyner va image"),
      page(GROUP, "pod-nima", "Pod nima?", {
        revisions: 3,
        // The address the page had before it was renamed.
        oldPaths: { uz: [`${GROUP}/pod-haqida`] },
        uz: {
          summary:
            "Pod — Kubernetesʼdagi eng kichik ishga tushiriladigan birlik. U bir yoki bir nechta konteynerni umumiy tarmoq va diskka ega holda birlashtiradi.",
          blocks: podBlocks({
            manifest: "Oddiy Pod manifesti",
            security: "Xavfsizlik nuqtai nazaridan",
            body: [
              "Yuqoridagi pod root foydalanuvchi sifatida ishga tushadi va hech qanday cheklovga ega emas. Keyingi darsda ",
              { text: "securityContext", code: true },
              " yordamida uni qanday himoyalashni koʻramiz.",
            ],
            note: [
              "Amaliyot: bu mavzu boʻyicha labʼni ",
              { text: "shu yerda", href: labHref },
              " sinab koʻring.",
            ],
          }),
        },
        // Translated: its own title, address and text in Russian and English (placeholders).
        texts: {
          ru: {
            title: "[RU] Pod",
            slug: "chto-takoe-pod",
            summary: "[ТЕКСТ]",
            blocks: podBlocks({
              manifest: "[РАЗДЕЛ] 1",
              security: "[РАЗДЕЛ] 2",
              body: ["[ТЕКСТ] ", { text: "securityContext", code: true }, " [ТЕКСТ]"],
              note: ["[ТЕКСТ] ", { text: "[ССЫЛКА]", href: labHref }],
            }),
          },
          en: {
            title: "[EN] Pod",
            slug: "what-is-a-pod",
            summary: "[TEXT]",
            blocks: podBlocks({
              manifest: "[SECTION] 1",
              security: "[SECTION] 2",
              body: ["[TEXT] ", { text: "securityContext", code: true }, " [TEXT]"],
              note: ["[TEXT] ", { text: "[LINK]", href: labHref }],
            }),
          },
        } as PageSpec["texts"],
      }),
      page(GROUP, "deployment", "Deployment"),
      page(GROUP, "service", "Service"),
      page(GROUP, "namespace", "Namespace"),
    ],
    {
      ru: { title: "[RU] Kubernetes", slug: "osnovy-kubernetes" },
      en: { title: "[EN] Kubernetes", slug: "kubernetes-basics" },
    },
  ),
  section("xavfsizlik", "Xavfsizlik", [
    page("xavfsizlik", "rbac", "RBAC"),
    page("xavfsizlik", "networkpolicy", "NetworkPolicy"),
    page("xavfsizlik", "pod-security", "Pod Security"),
    page("xavfsizlik", "secretlar", "Secretlar"),
    // Four levels: section, section, section, page.
    section("tarmoq", "[BOʻLIM] tarmoq", [
      section("siyosatlar", "[BOʻLIM] siyosatlar", [
        page("xavfsizlik", "default-deny", "[SAHIFA] default deny"),
      ]),
    ]),
  ]),
  section("devops", "DevOps", [
    page("devops", "linux-buyruqlari", "Linux buyruqlari"),
    page("devops", "git", "Git"),
    page("devops", "ci-cd", "CI/CD"),
    page("devops", "docker", "Docker"),
    // Every block of the reading set, in Uzbek only: Russian and English readers get it as is.
    page("devops", "bloklar-namunasi", "[SAHIFA] bloklar namunasi", {
      revisions: 2,
      uz: { blocks: sampleBlocks({ withQuiz: false }), summary: words(12) },
    }),
  ]),
];

type Placed = { spec: PageSpec; above: SectionSpec[] };
const placed: Placed[] = [];
(function place(nodes: Spec[], above: SectionSpec[]) {
  for (const node of nodes) {
    if (node.kind === "page") placed.push({ spec: node, above });
    else place(node.children, [...above, node]);
  }
})(tree, []);

/** The language a page's text is in for a reader of `locale`: its own, else Uzbek. */
const textLocale = (spec: PageSpec, locale: Locale): Locale => (spec.texts[locale] ? locale : "uz");
const textOf = (spec: PageSpec, locale: Locale): Text => spec.texts[locale] ?? spec.texts.uz;
const nameOf = (spec: SectionSpec, locale: Locale) => spec.names[locale] ?? spec.names.uz;

/** The slugs from the root in a language; a part without its own slug uses the Uzbek one. */
const pathOf = ({ spec, above }: Placed, locale: Locale): string =>
  [
    ...above.map((sectionSpec) => nameOf(sectionSpec, locale).slug),
    textOf(spec, locale).slug ?? spec.texts.uz.slug,
  ].join("/");

function treeFor(nodes: Spec[], locale: Locale, above: SectionSpec[]): Schemas["DocTreeNode"][] {
  return nodes.map((node) => {
    if (node.kind === "page") {
      const text = textOf(node, locale);
      return {
        id: node.id,
        kind: "page",
        title: text.title,
        label: text.title,
        slug: text.slug ?? node.texts.uz.slug,
        path: pathOf({ spec: node, above }, locale),
        items: [],
        children: [],
      };
    }
    const name = nameOf(node, locale);
    const children = treeFor(node.children, locale, [...above, node]);
    return {
      id: node.id,
      kind: "section",
      title: name.title,
      label: name.title,
      slug: name.slug,
      path: null,
      // The step 19 field: the section's own pages.
      items: children
        .filter((child) => child.kind === "page")
        .map((child) => ({ slug: child.slug, label: child.label })),
      children,
    };
  });
}

const neighbour = (at: Placed | undefined, locale: Locale): Schemas["DocNeighbour"] | null => {
  if (!at) return null;
  const { title } = textOf(at.spec, locale);
  return { label: title, title, path: pathOf(at, locale) };
};

const UPDATED = "2026-12-20T09:00:00Z";

/**
 * The page of a path, as core-api looks it up (D-243): in the asked language, then in the
 * others and among the addresses the page had before. `redirectTo` is set when the path is not
 * the current one of the asked language.
 */
function pageView(path: string, locale: Locale): Schemas["DocPageView"] {
  const index = placed.findIndex(
    (at) =>
      pathOf(at, locale) === path ||
      locales.some(
        (other) => pathOf(at, other) === path || at.spec.oldPaths?.[other]?.includes(path),
      ),
  );
  const at = placed[index];
  if (!at) throw notFound();
  const text = textOf(at.spec, locale);
  const current = pathOf(at, locale);
  return {
    id: at.spec.id,
    path: current,
    canonicalPath: current,
    redirectTo: current === path ? null : current,
    locale: textLocale(at.spec, locale),
    localeFallback: false,
    title: text.title,
    summary: text.summary,
    blocks: text.blocks,
    updatedAt: UPDATED,
    commentKey: at.spec.commentKey,
    previous: neighbour(placed[index - 1], locale),
    next: neighbour(placed[index + 1], locale),
    alternates: { uz: pathOf(at, "uz"), ru: pathOf(at, "ru"), en: pathOf(at, "en") },
  };
}

/** The words of a text, for the search. */
function plain(blocks: Block[]): string {
  const inline = (content: Schemas["PageInline"][]) =>
    content.map((part) => (typeof part === "string" ? part : part.text)).join("");
  const nodes = (list: Schemas["PageNode"][]) =>
    list.map((node) =>
      node.kind === "p" ? inline(node.content) : node.items.map(inline).join(" "),
    );
  return blocks
    .flatMap((block) => {
      switch (block.type) {
        case "heading":
        case "code":
          return [block.text];
        case "richText":
        case "callout":
          return nodes(block.nodes);
        default:
          return [];
      }
    })
    .join(" ");
}

/** Queries the tests use to see the search fail (a real query never looks like these). */
const FAILING = "e2e-xato";
const LIMITED = "e2e-limit";

function search(q: string, limit: number, locale: Locale): Schemas["DocSearchHit"][] {
  const needle = q.toLocaleLowerCase();
  return placed
    .flatMap((at) => {
      const text = textOf(at.spec, locale);
      const body = plain(text.blocks);
      const found = [text.title, text.summary, body].some((part) =>
        part.toLocaleLowerCase().includes(needle),
      );
      if (!found) return [];
      return [
        {
          path: pathOf(at, locale),
          title: text.title,
          section: at.above.map((sectionSpec) => nameOf(sectionSpec, locale).title).join(" / "),
          excerpt: (text.summary || body).slice(0, 200),
          locale: textLocale(at.spec, locale),
        },
      ];
    })
    .slice(0, limit);
}

const pathQuery = (query: URLSearchParams): string => {
  const path = query.get("path") ?? "";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*){0,3}$/.test(path)) throw notFound();
  return path;
};

export function docs({ get }: ReturnType<typeof router>) {
  get("/api/v1/docs", ({ locale }) => treeFor(tree, locale, []));
  get("/api/v1/docs/page", ({ query, locale }) => pageView(pathQuery(query), locale));
  get("/api/v1/docs/history", ({ query, locale }) => {
    const view = pageView(pathQuery(query), locale);
    const revisions = placed.find((at) => at.spec.id === view.id)?.spec.revisions ?? 1;
    // Newest first; a number and a date, no names.
    return Array.from({ length: revisions }, (_, i) => ({
      number: revisions - i,
      publishedAt: `2026-12-${String(20 - i * 5).padStart(2, "0")}T09:00:00Z`,
    }));
  });
  get("/api/v1/docs/search", ({ query, locale }) => {
    const q = (query.get("q") ?? "").trim();
    if (q.length < 2 || q.length > 100) throw new Fail(422, "validation");
    if (q === FAILING) throw new Fail(500, "internal");
    if (q === LIMITED) {
      const limited = new Fail(429, "rate-limited");
      limited.headers = { "retry-after": "60" };
      throw limited;
    }
    const limit = Number(query.get("limit") ?? 10);
    if (!Number.isInteger(limit) || limit < 1 || limit > 30) throw new Fail(422, "validation");
    return search(q, limit, locale);
  });
}
