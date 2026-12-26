import { randomUUID } from "node:crypto";
import type { Schemas } from "@kubesec/api-client";
import { isLocale, locales } from "@kubesec/i18n";
import { adminState } from "./admin.ts";
import { Fail, id, notFound, perUser, signedIn, type Call, type router } from "./http.ts";
import { VISUAL as VISUALS } from "./visual.ts";

/**
 * The texts of lessons and docs pages for the admin panel (step 21): a working copy and the
 * published revisions per language, the lesson metadata, the docs tree, the review queue and the
 * teachers of a course. Every administrator changes their own copy. All texts are placeholders
 * ("[MATN]"): the real ones are written in the editor.
 */

type Block = Schemas["PageBlock"];
type Revision = Schemas["Revision"];
type Draft = Schemas["ContentDraft"];
type Text = { working: Revision | null; revisions: Revision[] };
type Node = {
  id: string;
  kind: Schemas["DocNodeKind"];
  parent: string | null;
  names: Schemas["SectionNames"];
};

const AT = "2026-12-01T09:00:00Z";
/** Who the caller's own changes are signed with, and the other person of a `stale-draft`. */
const ME = id(0x7003);
const OTHER = id(0x7001);
/** The one visual the fixture knows; any other id is refused at its field. */
export const VISUAL = id(0x7901);
/** The visual lessons of api/visual.ts, which the editor's picker lists. */
const LISTED: ReadonlySet<string> = new Set(Object.values(VISUALS));
const DOC_LEVELS = 4;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const DOC = {
  section: id(0x7a01),
  page: id(0x7a02),
  draftPage: id(0x7a03),
  emptySection: id(0x7a04),
} as const;

/** Later than every time given before, so that two saves never share an `updatedAt`. */
let last = 0;
function stamp() {
  last = Math.max(Date.now(), last + 1);
  return new Date(last).toISOString();
}

const paragraph = (text: string): Block => ({
  type: "richText",
  nodes: [{ kind: "p", content: [text] }],
});

function revision(
  content: Draft,
  state: Revision["state"],
  extra: Partial<Revision> = {},
): Revision {
  return {
    id: randomUUID(),
    state,
    number: null,
    title: content.title,
    summary: content.summary ?? "",
    blocks: content.blocks,
    goals: content.goals ?? [],
    prerequisitesText: content.prerequisitesText ?? [],
    shortTitle: content.shortTitle ?? null,
    slug: content.slug ?? null,
    label: content.label ?? null,
    createdAt: AT,
    updatedAt: AT,
    createdBy: OTHER,
    updatedBy: OTHER,
    ...extra,
  };
}

const live = (content: Draft, number = 1, at = AT): Revision =>
  revision(content, "published", { number, publishedAt: at, publishedBy: ME });

const key = (kind: string, owner: string, locale: string) => `${kind}:${owner}:${locale}`;

const stateOf = perUser(() => ({
  texts: new Map<string, Text>([
    // The text lesson: published in Uzbek, a draft in Russian, nothing in English.
    [
      key("lessons", id(0x7202), "uz"),
      {
        working: null,
        revisions: [
          live({
            title: "Konteynerdan qochish misollari",
            summary: "[QISQA TAVSIF]",
            goals: ["[MAQSAD 1]", "[MAQSAD 2]"],
            blocks: [
              { type: "heading", level: 2, id: "kirish", text: "[SARLAVHA]" },
              paragraph("[MATN]"),
            ],
          }),
        ],
      },
    ],
    [
      key("lessons", id(0x7202), "ru"),
      {
        working: revision(
          { title: "[ЗАГОЛОВОК]", summary: "", blocks: [paragraph("[ТЕКСТ]")] },
          "draft",
        ),
        revisions: [],
      },
    ],
    // A video lesson whose first Uzbek text waits for review (the older of the two in the queue).
    [
      key("lessons", id(0x7203), "uz"),
      {
        working: revision(
          { title: "runAsNonRoot va runAsUser", summary: "", blocks: [paragraph("[MATN]")] },
          "submitted",
          { submittedAt: "2026-12-02T09:00:00Z", submittedBy: OTHER },
        ),
        revisions: [],
      },
    ],
    // The docs: one page published in Uzbek with a Russian text in review, one page as a draft.
    [
      key("docs", DOC.page, "uz"),
      {
        working: null,
        revisions: [live({ title: "[SAHIFA 1]", slug: "sahifa-1", blocks: [paragraph("[MATN]")] })],
      },
    ],
    [
      key("docs", DOC.page, "ru"),
      {
        working: revision(
          { title: "[СТРАНИЦА 1]", slug: "stranitsa-1", blocks: [paragraph("[ТЕКСТ]")] },
          "submitted",
          { submittedAt: "2026-12-03T09:00:00Z", submittedBy: OTHER },
        ),
        revisions: [],
      },
    ],
    [
      key("docs", DOC.draftPage, "uz"),
      {
        working: revision(
          { title: "[SAHIFA 2]", slug: "sahifa-2", blocks: [paragraph("[MATN]")] },
          "draft",
        ),
        revisions: [],
      },
    ],
  ]),
  metas: new Map<string, Schemas["LessonMeta"]>(),
  /** In order: the place of a node among its siblings is its place in this list. */
  nodes: [
    {
      id: DOC.section,
      kind: "section",
      parent: null,
      names: {
        uz: { title: "[BOʻLIM 1]", slug: "bolim-1" },
        ru: { title: "[РАЗДЕЛ 1]", slug: "razdel-1" },
      },
    },
    { id: DOC.page, kind: "page", parent: DOC.section, names: {} },
    { id: DOC.draftPage, kind: "page", parent: DOC.section, names: {} },
    {
      id: DOC.emptySection,
      kind: "section",
      parent: null,
      names: { uz: { title: "[BOʻLIM 2]", slug: "bolim-2" } },
    },
  ] as Node[],
  teachers: new Map<string, string[]>([[id(0x7102), [OTHER]]]),
}));
type State = ReturnType<typeof stateOf>;

function textOf(state: State, kind: string, owner: string, locale: string): Text {
  const at = key(kind, owner, locale);
  const known = state.texts.get(at);
  if (known) return known;
  const created: Text = { working: null, revisions: [] };
  state.texts.set(at, created);
  return created;
}

const publishedOf = (text: Text) => text.revisions.find((one) => one.state === "published") ?? null;

function summaryOf(text: Text): Schemas["LocaleSummary"] {
  const published = publishedOf(text);
  const { working } = text;
  return {
    state: published ? "published" : working ? (working.state as "draft" | "submitted") : "missing",
    hasWorkingCopy: working !== null,
    submitted: working?.state === "submitted",
    publishedNumber: published?.number ?? null,
    title: working?.title ?? published?.title ?? null,
    updatedAt: working?.updatedAt ?? published?.updatedAt ?? null,
  };
}

const localesOf = (state: State, kind: string, owner: string): Schemas["ContentLocales"] => ({
  uz: summaryOf(textOf(state, kind, owner, "uz")),
  ru: summaryOf(textOf(state, kind, owner, "ru")),
  en: summaryOf(textOf(state, kind, owner, "en")),
});

/** As core-api: answers carry the address of an image and the player's address of a video. */
const answeredBlocks = (blocks: Block[]): Block[] =>
  blocks.map((block): Block => {
    if (block.type === "image") return { ...block, mediaUrl: `/api/v1/media/${block.mediaId}` };
    if (block.type === "video" && block.url) return { ...block, embedUrl: block.url };
    if (block.type === "tabs") {
      return {
        ...block,
        tabs: block.tabs.map((tab) => ({ ...tab, blocks: answeredBlocks(tab.blocks) })),
      };
    }
    return block;
  });

const answered = (one: Revision): Revision => ({ ...one, blocks: answeredBlocks(one.blocks) });

// ---- The check of a saved text ----------------------------------------------------------------

type Refuse = (field: string, code?: string) => void;

/**
 * What core-api refuses with 422 and a JSON pointer, as far as the tests need it: an image
 * without `alt`, a visual that does not exist, an address that is not https, and (only here) the
 * text "[422]", which stands for any rule that only the API knows. Tabs are checked like the list.
 */
function checkBlocks(blocks: Block[], at: string, refuse: Refuse) {
  blocks.forEach((block, i) => {
    const here = `${at}/${i}`;
    for (const [field, value] of Object.entries(block)) {
      if (value === "[422]") refuse(`${here}/${field}`);
    }
    if (block.type === "image" && block.alt.trim() === "") refuse(`${here}/alt`, "length");
    if (block.type === "visual" && block.visualId !== VISUAL && !LISTED.has(block.visualId)) {
      refuse(`${here}/visualId`, "unknown-visual");
    }
    if (block.type === "video" && block.url && !block.url.startsWith("https://")) {
      refuse(`${here}/url`, "unsafe-href");
    }
    if (block.type === "tabs") {
      block.tabs.forEach((tab, t) => {
        if (tab.label === "[422]") refuse(`${here}/tabs/${t}/label`);
        checkBlocks(tab.blocks, `${here}/tabs/${t}/blocks`, refuse);
      });
    }
  });
}

const slugOf = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "sahifa";

function clean(kind: string, locale: string, body: Draft): Draft {
  const errors: Schemas["FieldError"][] = [];
  const refuse: Refuse = (field, code = "invalid") =>
    errors.push({ field, code, message: `${field} is not valid` });
  const title = body.title.trim();
  if (title === "" || title.length > 200) refuse("/title", "length");
  if ((body.summary ?? "").length > 600) refuse("/summary", "length");
  let slug = body.slug?.trim() || null;
  if (kind === "lessons" && slug) refuse("/slug");
  if (kind === "docs") {
    if (slug && !SLUG.test(slug)) refuse("/slug", "slug");
    if (!slug && locale === "uz") slug = slugOf(title);
  }
  checkBlocks(body.blocks, "/blocks", refuse);
  if (errors.length > 0) {
    const fail = new Fail(422, "validation", "The text has invalid fields");
    fail.problem.errors = errors;
    throw fail;
  }
  return { ...body, title, slug };
}

// ---- Markdown ---------------------------------------------------------------------------------

/** The text as a file: front matter, then headings and paragraphs (the other blocks by name). */
function exported(one: Revision): string {
  const body = one.blocks.map((block) => {
    if (block.type === "heading") return `${"#".repeat(block.level)} ${block.text}`;
    if (block.type === "richText") {
      return block.nodes
        .map((node) =>
          (node.kind === "p" ? node.content : node.items.flat())
            .map((part) => (typeof part === "string" ? part : part.text))
            .join(""),
        )
        .join("\n\n");
    }
    return `<!-- ${block.type} -->`;
  });
  return [`---`, `title: ${one.title}`, `summary: ${one.summary}`, `---`, "", ...body].join("\n\n");
}

/**
 * Reads what `exported` writes. Like core-api's parser it names the line of what it refuses:
 * a file without front matter or title, and a directive (`::name`) that does not exist.
 */
function imported(source: string): Draft {
  const lines = source.split(/\r?\n/);
  const errors: Schemas["FieldError"][] = [];
  const refuse = (line: number, message: string) =>
    errors.push({ field: "/source", code: "markdown", message: `Line ${line}: ${message}` });
  const front = new Map<string, string>();
  let at = 0;
  if (lines[0]?.trim() !== "---") {
    refuse(1, "the file does not start with front matter.");
  } else {
    for (at = 1; at < lines.length && lines[at]?.trim() !== "---"; at++) {
      const match = /^(\w+):\s*(.*)$/.exec(lines[at] ?? "");
      if (match?.[1]) front.set(match[1], match[2] ?? "");
    }
    at++;
    if (!front.get("title")) refuse(1, "the front matter has no title.");
  }
  const blocks: Block[] = [];
  for (; at < lines.length; at++) {
    const line = (lines[at] ?? "").trim();
    if (line === "" || line.startsWith("<!--")) continue;
    const heading = /^(#{2,4}) (.+)$/.exec(line);
    const directive = /^::(\w+)/.exec(line);
    if (directive) refuse(at + 1, `there is no directive “${directive[1]}”.`);
    else if (heading)
      blocks.push({ type: "heading", level: heading[1]?.length ?? 2, text: heading[2] ?? "" });
    else blocks.push(paragraph(line));
  }
  if (errors.length > 0) {
    const fail = new Fail(422, "validation", "The file could not be read");
    fail.problem.errors = errors;
    throw fail;
  }
  return { title: front.get("title") ?? "", summary: front.get("summary") ?? "", blocks };
}

// ---- For the tests ----------------------------------------------------------------------------

/**
 * `/e2e/content`: another person saves the working copy of a text (or deletes it), as a second
 * editor would between the moment the form was opened and its save.
 */
export function contentControl(
  user: string,
  body: { kind?: string; id?: string; locale?: unknown; action?: "save" | "discard" },
) {
  if (!isLocale(body.locale) || !body.kind || !body.id) throw new Fail(400, "bad-request");
  const text = textOf(stateOf(user), body.kind, body.id, body.locale);
  if (body.action === "discard") {
    text.working = null;
    return { updatedAt: null };
  }
  const base = text.working ?? publishedOf(text);
  text.working = revision(
    { title: "[BOSHQA MUHARRIR MATNI]", blocks: base?.blocks ?? [paragraph("[MATN]")] },
    "draft",
    { id: text.working?.id ?? randomUUID(), updatedAt: stamp(), slug: base?.slug ?? null },
  );
  return { updatedAt: text.working.updatedAt };
}

// ---- Routes -----------------------------------------------------------------------------------

export function content(routes: ReturnType<typeof router>) {
  /** The caller's state; like core-api's admin routes, only for administrators. */
  const admins = (call: Call) => {
    const caller = signedIn(call);
    if (!caller.startsWith("admin")) throw new Fail(403, "forbidden");
    return { state: stateOf(caller), courses: adminState(caller).courses, caller };
  };
  const lessonOf = (call: Call, wanted = call.params.id) => {
    for (const course of admins(call).courses) {
      for (const part of course.modules) {
        const lesson = part.lessons.find((item) => item.id === wanted);
        if (lesson) return { course, moduleId: part.id, lesson };
      }
    }
    throw notFound();
  };
  const nodeOf = (state: State, wanted = "") => {
    const node = state.nodes.find((item) => item.id === wanted);
    if (!node) throw notFound();
    return node;
  };
  /** The text a call is about: the lesson or docs page must exist, the language be one of ours. */
  const textAt = (call: Call) => {
    const { state } = admins(call);
    const { kind = "", id: owner = "", locale = "" } = call.params;
    if (!isLocale(locale)) throw notFound();
    if (kind === "lessons") lessonOf(call, owner);
    else if (kind !== "docs" || nodeOf(state, owner).kind !== "page") throw notFound();
    return { text: textOf(state, kind, owner, locale), kind, locale };
  };
  const revisionAt = (call: Call) => {
    const found = textAt(call).text.revisions.find((one) => one.id === call.params.rev);
    if (!found) throw notFound();
    return found;
  };
  const write = (text: Text, draft: Draft): Revision => {
    const now = stamp();
    text.working = revision(draft, "draft", {
      id: text.working?.id ?? randomUUID(),
      createdAt: text.working?.createdAt ?? now,
      createdBy: text.working?.createdBy ?? ME,
      updatedAt: now,
      updatedBy: ME,
      reviewNote: text.working?.reviewNote ?? null,
      returnedAt: text.working?.returnedAt ?? null,
    });
    return answered(text.working);
  };

  // Lessons: what is the same in every language.
  const metaOf = (call: Call): Schemas["LessonMeta"] => {
    const { state } = admins(call);
    const { lesson } = lessonOf(call);
    const known = state.metas.get(lesson.id);
    if (known) return known;
    const created: Schemas["LessonMeta"] = {
      level: null,
      durationSeconds: lesson.durationSeconds ?? null,
      lastChecked: null,
      prerequisiteLessons: [],
      relatedLabs: [],
      sources: [],
      toolVersions: [],
    };
    state.metas.set(lesson.id, created);
    return created;
  };
  const lessonSummary = (call: Call): Schemas["LessonContentSummary"] => {
    const { course, moduleId, lesson } = lessonOf(call);
    return {
      ...metaOf(call),
      id: lesson.id,
      kind: lesson.kind,
      slug: lesson.slug,
      courseId: course.id,
      courseSlug: course.slug,
      moduleId,
      locales: localesOf(admins(call).state, "lessons", lesson.id),
    };
  };
  routes.get("/api/v1/admin/content/lessons/{id}", lessonSummary);
  routes.patch("/api/v1/admin/content/lessons/{id}/meta", (call) => {
    const meta = metaOf(call);
    const patch = call.body as Schemas["LessonMetaPatch"];
    const bad = (patch.sources ?? []).findIndex((source) => !source.url.startsWith("https://"));
    if (bad !== -1) {
      const fail = new Fail(422, "validation", "A source is not an https address");
      fail.problem.errors = [
        { field: `/sources/${bad}/url`, code: "https", message: "https only" },
      ];
      throw fail;
    }
    // A scalar that is `null` is removed; a list that is absent or `null` stays.
    if ("level" in patch) meta.level = patch.level ?? null;
    if ("durationSeconds" in patch) meta.durationSeconds = patch.durationSeconds ?? null;
    if ("lastChecked" in patch) meta.lastChecked = patch.lastChecked ?? null;
    if (patch.prerequisiteLessons) meta.prerequisiteLessons = patch.prerequisiteLessons;
    if (patch.relatedLabs) meta.relatedLabs = patch.relatedLabs;
    if (patch.sources) meta.sources = patch.sources;
    if (patch.toolVersions) meta.toolVersions = patch.toolVersions;
    return lessonSummary(call);
  });

  // The review queue: every submitted working copy, the one that waits longest first.
  routes.get("/api/v1/admin/content/review", (call) => {
    const { state, courses } = admins(call);
    const items: Schemas["ContentReviewItem"][] = [];
    for (const [at, text] of state.texts) {
      const [kind = "", owner = "", locale = ""] = at.split(":");
      const { working } = text;
      if (working?.state !== "submitted" || !isLocale(locale)) continue;
      const course = courses.find((one) =>
        one.modules.some((part) => part.lessons.some((lesson) => lesson.id === owner)),
      );
      // A lesson that was deleted since takes its texts with it.
      if (kind === "lessons" && !course) continue;
      if (kind === "docs" && !state.nodes.some((node) => node.id === owner)) continue;
      items.push({
        kind: kind === "lessons" ? "lesson" : "doc",
        id: owner,
        locale,
        revision: working.id,
        title: working.title,
        first: publishedOf(text) === null,
        submittedAt: working.submittedAt ?? working.updatedAt,
        submittedBy: working.submittedBy ?? null,
        courseId: course?.id ?? null,
        courseTitle: course?.title ?? null,
      });
    }
    return items.sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  });

  // The docs tree.
  const childrenOf = (state: State, parent: string | null) =>
    state.nodes.filter((node) => node.parent === parent);
  /** The Uzbek address of a page once it is published there. */
  const pathOf = (state: State, node: Node): string | null => {
    const slug = publishedOf(textOf(state, "docs", node.id, "uz"))?.slug;
    if (!slug) return null;
    const above: string[] = [];
    for (let at = node.parent; at; at = nodeOf(state, at).parent) {
      above.unshift(nodeOf(state, at).names.uz?.slug ?? "");
    }
    return [...above, slug].join("/");
  };
  const tree = (state: State, parent: string | null): Schemas["AdminDocNode"][] =>
    childrenOf(state, parent).map((node, position) => ({
      id: node.id,
      kind: node.kind,
      position,
      commentKey: `docs:${node.id}`,
      names: node.kind === "section" ? node.names : null,
      locales: node.kind === "page" ? localesOf(state, "docs", node.id) : null,
      path: node.kind === "page" ? pathOf(state, node) : null,
      children: tree(state, node.id),
    }));
  /** How many levels a node has above it, itself counted. */
  const levelOf = (state: State, node: Node | null): number =>
    node ? 1 + levelOf(state, node.parent ? nodeOf(state, node.parent) : null) : 0;
  const heightOf = (state: State, node: Node): number =>
    1 + Math.max(0, ...childrenOf(state, node.id).map((child) => heightOf(state, child)));
  const parentOf = (state: State, wanted: string | null | undefined) => {
    if (!wanted) return null;
    const parent = nodeOf(state, wanted);
    if (parent.kind !== "section") throw new Fail(422, "validation", "A page holds nothing");
    return parent;
  };

  routes.get("/api/v1/admin/content/docs", (call) => tree(admins(call).state, null));
  routes.post("/api/v1/admin/content/docs/nodes", (call) => {
    const { state } = admins(call);
    const body = call.body as Schemas["NewDocNode"];
    const parent = parentOf(state, body.parentId);
    if (levelOf(state, parent) + 1 > DOC_LEVELS) throw new Fail(422, "validation", "Too deep");
    const created: Node = {
      id: randomUUID(),
      kind: body.kind,
      parent: parent?.id ?? null,
      names: {},
    };
    state.nodes.push(created);
    return { id: created.id };
  });
  routes.patch("/api/v1/admin/content/docs/nodes/{id}", (call) => {
    const { state } = admins(call);
    const node = nodeOf(state, call.params.id);
    const patch = call.body as Schemas["DocNodePatch"];
    // An absent `parentId` leaves the node in its section; `null` is the top level.
    const parent =
      "parentId" in patch ? parentOf(state, patch.parentId) : parentOf(state, node.parent);
    for (let at = parent; at; at = at.parent ? nodeOf(state, at.parent) : null) {
      if (at.id === node.id) throw new Fail(422, "validation", "A section cannot hold itself");
    }
    if (levelOf(state, parent) + heightOf(state, node) > DOC_LEVELS) {
      throw new Fail(422, "validation", "Too deep");
    }
    state.nodes.splice(state.nodes.indexOf(node), 1);
    node.parent = parent?.id ?? null;
    const siblings = childrenOf(state, node.parent);
    const position = Math.min(Math.max(patch.position ?? siblings.length, 0), siblings.length);
    const next = siblings[position];
    state.nodes.splice(next ? state.nodes.indexOf(next) : state.nodes.length, 0, node);
  });
  routes.put("/api/v1/admin/content/docs/nodes/{id}/names/{locale}", (call) => {
    const { state } = admins(call);
    const node = nodeOf(state, call.params.id);
    const { locale = "" } = call.params;
    const name = call.body as Schemas["SectionName"];
    if (node.kind !== "section" || !isLocale(locale)) throw notFound();
    if (locale !== "uz" && !node.names.uz) throw new Fail(409, "uzbek-first");
    const errors: Schemas["FieldError"][] = [];
    if (name.title.trim() === "") errors.push({ field: "/title", code: "length", message: "" });
    if (!SLUG.test(name.slug)) errors.push({ field: "/slug", code: "slug", message: "" });
    if (errors.length > 0) {
      const fail = new Fail(422, "validation", "The name has invalid fields");
      fail.problem.errors = errors;
      throw fail;
    }
    const taken = childrenOf(state, node.parent).some(
      (other) => other !== node && other.names[locale]?.slug === name.slug,
    );
    if (taken) throw new Fail(409, "slug-taken");
    node.names = { ...node.names, [locale]: { title: name.title.trim(), slug: name.slug } };
  });
  routes.delete("/api/v1/admin/content/docs/nodes/{id}", (call) => {
    const { state } = admins(call);
    const node = nodeOf(state, call.params.id);
    if (childrenOf(state, node.id).length > 0) throw new Fail(409, "not-empty");
    const everLive = locales.some(
      (locale) => textOf(state, "docs", node.id, locale).revisions.length > 0,
    );
    if (everLive) throw new Fail(409, "published");
    state.nodes.splice(state.nodes.indexOf(node), 1);
  });

  // One text in one language.
  routes.get("/api/v1/admin/content/{kind}/{id}/{locale}", (call) => {
    const { text } = textAt(call);
    const published = publishedOf(text);
    return {
      working: text.working ? answered(text.working) : null,
      published: published ? answered(published) : null,
      revisions: text.revisions.map((one) => ({
        id: one.id,
        number: one.number ?? 0,
        state: one.state,
        publishedAt: one.publishedAt ?? AT,
        publishedBy: one.publishedBy ?? null,
      })),
    };
  });
  routes.put("/api/v1/admin/content/{kind}/{id}/{locale}/draft", (call) => {
    const { text, kind, locale } = textAt(call);
    const body = call.body as Draft;
    const draft = clean(kind, locale, body);
    // No base means "there was no working copy when I opened it" (backend D-260).
    if ((body.baseUpdatedAt ?? null) !== (text.working?.updatedAt ?? null)) {
      throw new Fail(409, "stale-draft", "The working copy was saved by someone else");
    }
    return write(text, draft);
  });
  routes.delete("/api/v1/admin/content/{kind}/{id}/{locale}/draft", (call) => {
    const { text } = textAt(call);
    if (!text.working) throw new Fail(409, "no-draft");
    text.working = null;
  });
  routes.post("/api/v1/admin/content/{kind}/{id}/{locale}/submit", (call) => {
    const { working } = textAt(call).text;
    if (!working) throw new Fail(409, "no-draft");
    Object.assign(working, { state: "submitted", submittedAt: stamp(), submittedBy: ME });
    return answered(working);
  });
  routes.post("/api/v1/admin/content/{kind}/{id}/{locale}/return", (call) => {
    const { working } = textAt(call).text;
    if (working?.state !== "submitted") throw new Fail(409, "not-submitted");
    const { note } = call.body as Schemas["ReturnRequest"];
    const now = stamp();
    Object.assign(working, { state: "draft", reviewNote: note, returnedAt: now, updatedAt: now });
    return answered(working);
  });
  routes.post("/api/v1/admin/content/{kind}/{id}/{locale}/publish", (call) => {
    const { text } = textAt(call);
    const { working } = text;
    if (!working) throw new Fail(409, "no-draft");
    const now = stamp();
    for (const one of text.revisions) {
      if (one.state === "published") one.state = "superseded";
    }
    const published: Revision = {
      ...working,
      state: "published",
      number: Math.max(0, ...text.revisions.map((one) => one.number ?? 0)) + 1,
      updatedAt: now,
      publishedAt: now,
      publishedBy: ME,
      reviewNote: null,
    };
    text.revisions.unshift(published);
    text.working = null;
    return answered(published);
  });
  routes.get("/api/v1/admin/content/{kind}/{id}/{locale}/revisions/{rev}", (call) =>
    answered(revisionAt(call)),
  );
  routes.post("/api/v1/admin/content/{kind}/{id}/{locale}/revisions/{rev}/restore", (call) => {
    const { title, summary, blocks, goals, prerequisitesText, shortTitle, slug, label } =
      revisionAt(call);
    return write(textAt(call).text, {
      title,
      summary,
      blocks,
      goals,
      prerequisitesText,
      shortTitle,
      slug,
      label,
    });
  });
  routes.get("/api/v1/admin/content/{kind}/{id}/{locale}/export", (call) => {
    const { text } = textAt(call);
    const one = text.working ?? publishedOf(text);
    if (!one) throw notFound();
    return exported(one);
  });
  routes.post("/api/v1/admin/content/{kind}/{id}/{locale}/import", (call) => {
    const { text, kind, locale } = textAt(call);
    const { source } = call.body as Schemas["ImportRequest"];
    return write(text, clean(kind, locale, imported(source)));
  });

  // The teachers of a course: holders of the role only.
  const teachersOf = (call: Call) => {
    const { state, courses } = admins(call);
    const course = courses.find((one) => one.id === call.params.id);
    if (!course) throw notFound();
    return { state, course };
  };
  routes.get("/api/v1/admin/courses/{id}/teachers", (call) => {
    const { state, course } = teachersOf(call);
    return { userIds: state.teachers.get(course.id) ?? [] };
  });
  routes.put("/api/v1/admin/courses/{id}/teachers", (call) => {
    const { state, course, caller } = { ...teachersOf(call), caller: signedIn(call) };
    const { userIds } = call.body as Schemas["CourseTeachersBody"];
    const teachers = adminState(caller).users.filter((user) =>
      user.identity?.roles.includes("teacher"),
    );
    const bad = userIds.findIndex((wanted) => !teachers.some((user) => user.id === wanted));
    if (bad !== -1) {
      const fail = new Fail(422, "validation", "Not a teacher");
      fail.problem.errors = [{ field: `/userIds/${bad}`, code: "not-teacher", message: "" }];
      throw fail;
    }
    state.teachers.set(course.id, [...new Set(userIds)]);
    return { userIds: state.teachers.get(course.id) ?? [] };
  });
}
