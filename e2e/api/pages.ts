import { randomUUID } from "node:crypto";
import type { Schemas } from "@kubesec/api-client";
import { isLocale, type Locale } from "@kubesec/i18n";
import en from "../../apps/web/messages/en.json" with { type: "json" };
import ru from "../../apps/web/messages/ru.json" with { type: "json" };
import uz from "../../apps/web/messages/uz.json" with { type: "json" };
import { Binary, Fail, id, notFound, perUser, signedIn, type Call, type router } from "./http.ts";
import { SAMPLE_IMAGE, sampleImage } from "./reading.ts";

/**
 * Editable pages (step 20): `about` in three languages, its drafts and revisions, and the image
 * uploads. As core-api's seed, every language starts with one published revision whose blocks are
 * the About text of the web app's messages. Every signed-in person has their own copy, so a test
 * that publishes does not change the page of the others; a visitor without a session gets the
 * seed. Uploaded images are kept for everyone (their addresses are public).
 */

type Block = Schemas["PageBlock"];
type Revision = Schemas["PageRevision"];
type Languages = { draft: Revision | null; revisions: Revision[] };

const AT = "2026-12-01T09:00:00Z";
const ADMIN = id(0x9f01);
const MESSAGES = { uz, ru, en };

/** core-api's seed (contract 2.8): hero, values, the team title and four placeholder members. */
function seedBlocks(locale: Locale): Block[] {
  const t = MESSAGES[locale].about;
  return [
    { type: "hero", eyebrow: t.eyebrow, title: t.title, lead: t.lead },
    { type: "cards", items: t.values },
    { type: "heading", level: 2, text: t.teamTitle },
    ...[1, 2, 3, 4].map((): Block => ({
      type: "teamMember",
      name: t.memberName,
      role: t.memberRole,
    })),
  ];
}

const seed = (locale: Locale): Languages => ({
  draft: null,
  revisions: [
    {
      id: randomUUID(),
      state: "published",
      number: 1,
      title: MESSAGES[locale].about.title,
      description: MESSAGES[locale].about.lead,
      blocks: seedBlocks(locale),
      createdAt: AT,
      updatedAt: AT,
      publishedAt: AT,
      publishedBy: null,
    },
  ],
});

const stateOf = perUser(() => ({ uz: seed("uz"), ru: seed("ru"), en: seed("en") }));

/** For the tests (`/e2e/pages`): takes a language of a user's page away, as if never written. */
export function forgetPage(user: string, locale: unknown) {
  if (!isLocale(locale)) throw new Fail(400, "bad-request");
  stateOf(user)[locale] = { draft: null, revisions: [] };
  return { locale };
}

// ---- Images ----------------------------------------------------------------------------------

export const IMAGE_MAX_BYTES = 2 * 1024 * 1024;
/** Uploads, and the image of the sample lesson and docs page (reading.ts). */
const media = new Map<string, Binary>([[SAMPLE_IMAGE, sampleImage]]);

/** The type the bytes themselves say (core-api reads the same signatures). */
export function kindOf(bytes: Buffer): Schemas["ImageKind"] | null {
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "image/png";
  if (bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) return "image/jpeg";
  const riff = bytes.subarray(0, 4).toString("latin1") === "RIFF";
  if (riff && bytes.subarray(8, 12).toString("latin1") === "WEBP") return "image/webp";
  return null;
}

const mediaUrl = (mediaId: string) => `/api/v1/media/${mediaId}`;

/** As core-api: answers carry the address of every image next to its id. */
const withUrls = (blocks: Block[]): Block[] =>
  blocks.map((block) =>
    block.type === "image"
      ? { ...block, mediaUrl: mediaUrl(block.mediaId) }
      : block.type === "teamMember" && block.photoMediaId
        ? { ...block, photoUrl: mediaUrl(block.photoMediaId) }
        : block,
  );

const answered = (revision: Revision): Revision => ({
  ...revision,
  blocks: withUrls(revision.blocks),
});

// ---- The check of a saved page ---------------------------------------------------------------

const safeHref = (href: string) =>
  /^(https:\/\/|http:\/\/|mailto:|#|\/(?!\/))/.test(href) && !/[\u0000-\u001f\\]/.test(href);

/**
 * What core-api refuses with 422 and a JSON pointer, as far as the tests need it: an empty title,
 * an unsafe address, an image without `alt` or that was never uploaded, and (only here) the text
 * "[422]", which stands for any rule that only the API knows.
 */
function clean(body: Schemas["PageContent"]): Schemas["PageContent"] {
  const errors: Schemas["FieldError"][] = [];
  const refuse = (field: string, code = "invalid") =>
    errors.push({ field, code, message: `${field} is not valid` });
  const title = body.title.trim();
  if (title === "" || title.length > 200) refuse("/title", "length");
  const blocks = body.blocks.map((block, i): Block => {
    const at = `/blocks/${i}`;
    for (const [key, value] of Object.entries(block)) {
      if (value === "[422]") refuse(`${at}/${key}`);
    }
    switch (block.type) {
      case "image": {
        if (!media.has(block.mediaId)) refuse(`${at}/mediaId`, "unknown-media");
        if (block.alt.trim() === "") refuse(`${at}/alt`, "length");
        return { type: "image", mediaId: block.mediaId, alt: block.alt, caption: block.caption };
      }
      case "teamMember": {
        if (block.photoMediaId && !media.has(block.photoMediaId)) {
          refuse(`${at}/photoMediaId`, "unknown-media");
        }
        if (block.photoMediaId && !block.photoAlt?.trim()) refuse(`${at}/photoAlt`, "length");
        block.links?.forEach((link, j) => {
          if (!safeHref(link.href)) refuse(`${at}/links/${j}/href`, "unsafe-href");
        });
        // As core-api: the address an answer carried is not stored.
        return { ...block, photoUrl: undefined };
      }
      case "cta":
        if (!safeHref(block.href)) refuse(`${at}/href`, "unsafe-href");
        return block;
      case "richText":
        block.nodes.forEach((node, n) => {
          const lines = node.kind === "p" ? [node.content] : node.items;
          lines.forEach((line, l) =>
            line.forEach((part, p) => {
              if (typeof part === "string" || !part.href || safeHref(part.href)) return;
              const inside = node.kind === "p" ? `content/${p}` : `items/${l}/${p}`;
              refuse(`${at}/nodes/${n}/${inside}/href`, "unsafe-href");
            }),
          );
        });
        return block;
      default:
        return block;
    }
  });
  if (errors.length > 0) {
    const fail = new Fail(422, "validation", "The page has invalid fields");
    fail.problem.errors = errors;
    throw fail;
  }
  return { title, description: (body.description ?? "").trim(), blocks };
}

// ---- Routes ----------------------------------------------------------------------------------

/**
 * Stores an uploaded image as core-api does (step 20 limits): the type is read from the bytes
 * and must be the one the request named. `POST /admin/media` and `POST /teach/media` use it.
 */
export function storeImage(call: Call): Schemas["Media"] {
  if (call.bytes.length > IMAGE_MAX_BYTES) throw new Fail(413, "payload-too-large");
  const contentType = kindOf(call.bytes);
  if (!contentType || contentType !== call.contentType) {
    throw new Fail(415, "unsupported-media-type");
  }
  const mediaId = randomUUID();
  media.set(mediaId, new Binary(contentType, call.bytes));
  // The size of a PNG is in its header; the tests upload nothing else whose size matters.
  const png = contentType === "image/png";
  return {
    id: mediaId,
    url: mediaUrl(mediaId),
    contentType,
    sizeBytes: call.bytes.length,
    width: png ? call.bytes.readUInt32BE(16) : 1,
    height: png ? call.bytes.readUInt32BE(20) : 1,
  };
}

/** Whether an image with this id was uploaded. */
export const imageExists = (mediaId: string) => media.has(mediaId);

export function pages(routes: ReturnType<typeof router>) {
  /** The language of the caller's page; like core-api, only for administrators. */
  const languageOf = (call: Call): Languages => {
    const caller = signedIn(call);
    if (!caller.startsWith("admin")) throw new Fail(403, "forbidden");
    const { slug, locale } = call.params;
    if (slug !== "about" || !isLocale(locale)) throw notFound();
    return stateOf(caller)[locale];
  };
  const published = (language: Languages) =>
    language.revisions.find((revision) => revision.state === "published") ?? null;
  const revisionOf = (call: Call) => {
    const found = languageOf(call).revisions.find((revision) => revision.id === call.params.id);
    if (!found) throw notFound();
    return found;
  };
  const draftFrom = (language: Languages, content: Schemas["PageContent"]): Revision => {
    const now = new Date().toISOString();
    language.draft = {
      id: language.draft?.id ?? randomUUID(),
      state: "draft",
      number: null,
      title: content.title,
      description: content.description ?? "",
      blocks: content.blocks,
      createdAt: language.draft?.createdAt ?? now,
      updatedAt: now,
      publishedAt: null,
      publishedBy: null,
    };
    return answered(language.draft);
  };

  routes.get("/api/v1/admin/pages", (call) => {
    const caller = signedIn(call);
    if (!caller.startsWith("admin")) throw new Fail(403, "forbidden");
    const state = stateOf(caller);
    const summary = (language: Languages): Schemas["PageLocaleSummary"] => {
      const live = published(language);
      return {
        state: live ? "published" : language.draft ? "draft" : "missing",
        hasDraft: language.draft !== null,
        publishedNumber: live?.number ?? null,
        publishedAt: live?.publishedAt ?? null,
      };
    };
    return [
      {
        slug: "about",
        locales: { uz: summary(state.uz), ru: summary(state.ru), en: summary(state.en) },
      },
    ];
  });

  routes.get("/api/v1/admin/pages/{slug}/{locale}", (call) => {
    const language = languageOf(call);
    const live = published(language);
    return {
      slug: "about",
      locale: call.params.locale as Locale,
      draft: language.draft ? answered(language.draft) : null,
      published: live ? answered(live) : null,
      revisions: language.revisions.map((revision) => ({
        id: revision.id,
        number: revision.number ?? 0,
        state: revision.state,
        publishedAt: revision.publishedAt ?? AT,
        publishedBy: revision.publishedBy ?? null,
      })),
    };
  });

  routes.put("/api/v1/admin/pages/{slug}/{locale}/draft", (call) =>
    draftFrom(languageOf(call), clean(call.body as Schemas["PageContent"])),
  );

  routes.delete("/api/v1/admin/pages/{slug}/{locale}/draft", (call) => {
    const language = languageOf(call);
    if (!language.draft) throw new Fail(409, "no-draft");
    language.draft = null;
  });

  routes.post("/api/v1/admin/pages/{slug}/{locale}/publish", (call) => {
    const language = languageOf(call);
    const { draft } = language;
    if (!draft) throw new Fail(409, "no-draft");
    if (draft.blocks.length === 0) throw new Fail(422, "validation", "The page has no blocks");
    const now = new Date().toISOString();
    for (const revision of language.revisions) {
      if (revision.state === "published") revision.state = "superseded";
    }
    const live: Revision = {
      ...draft,
      state: "published",
      number: Math.max(0, ...language.revisions.map((revision) => revision.number ?? 0)) + 1,
      updatedAt: now,
      publishedAt: now,
      publishedBy: ADMIN,
    };
    language.revisions.unshift(live);
    language.draft = null;
    return answered(live);
  });

  routes.get("/api/v1/admin/pages/{slug}/{locale}/revisions/{id}", (call) =>
    answered(revisionOf(call)),
  );

  routes.post("/api/v1/admin/pages/{slug}/{locale}/revisions/{id}/restore", (call) => {
    const { title, description, blocks } = revisionOf(call);
    return draftFrom(languageOf(call), { title, description, blocks });
  });

  routes.post("/api/v1/admin/media", (call) => {
    if (!signedIn(call).startsWith("admin")) throw new Fail(403, "forbidden");
    return storeImage(call);
  });

  // Public
  routes.get("/api/v1/pages/{slug}", (call) => {
    if (call.params.slug !== "about") throw notFound();
    const state = stateOf(call.user ?? "");
    // The asked language when it is published, else Uzbek (the server sets `localeFallback`).
    const order = [call.locale, "uz"] as const;
    const chosen = order.find((candidate) => published(state[candidate]));
    const live = chosen ? published(state[chosen]) : null;
    if (!chosen || !live) throw notFound();
    return {
      slug: "about",
      locale: chosen,
      localeFallback: false,
      title: live.title,
      description: live.description,
      blocks: withUrls(live.blocks),
      publishedAt: live.publishedAt ?? AT,
    };
  });

  routes.get("/api/v1/media/{id}", (call) => {
    const found = media.get(call.params.id ?? "");
    if (!found) throw notFound();
    return found;
  });
}
