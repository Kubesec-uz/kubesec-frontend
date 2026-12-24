import type { Schemas } from "@kubesec/api-client";
import { locales, type Locale } from "@/i18n/config";
import { richTextToSource, sourceToRichText } from "@kubesec/content-editor/blocks";
import { fromTashkent, toTashkent } from "@/lib/time";

/**
 * The CTF screens of the admin app (step 20 contract 3.9): the choices of the forms, and what
 * turns a form into the API's bodies. A rich text is edited as plain text with a little Markdown
 * (@kubesec/content-editor), a time as Tashkent time (lib/time.ts); the API stores typed nodes and UTC.
 */

export const CATEGORIES = [
  "web",
  "crypto",
  "forensics",
  "pwn",
  "reverse",
  "osint",
  "k8s",
  "linux",
  "misc",
] as const satisfies readonly Schemas["Category"][];
export const DIFFICULTIES = [
  "easy",
  "medium",
  "hard",
  "insane",
] as const satisfies readonly Schemas["ChallengeDifficulty"][];
export const CHALLENGE_KINDS = [
  "static",
  "instance",
] as const satisfies readonly Schemas["ChallengeKind"][];
export const SCORINGS = ["static", "dynamic"] as const satisfies readonly Schemas["Scoring"][];
export const FLAG_KINDS = [
  "static",
  "regex",
  "dynamic",
] as const satisfies readonly Schemas["FlagKind"][];
export const CHALLENGE_STATUSES = [
  "draft",
  "published",
  "archived",
] as const satisfies readonly Schemas["ChallengeStatus"][];
export const EVENT_ACCESS = [
  "everyone",
  "class",
  "invite",
] as const satisfies readonly Schemas["EventAccess"][];
export const EVENT_MODES = ["solo", "teams"] as const satisfies readonly Schemas["EventMode"][];

/** The API's limits that the forms name before a request is made. */
export const CTF_LIMITS = {
  tags: 10,
  hints: 20,
  attachments: 20,
  attachmentBytes: 20 * 1024 * 1024,
  flag: 512,
  pattern: 500,
  reason: 500,
  teamSize: { min: 2, max: 20 },
} as const;

const pick =
  <T extends string>(options: readonly T[]) =>
  (value: string): T | null =>
    options.find((option) => option === value) ?? null;

export const asCategory = pick(CATEGORIES);
export const asDifficulty = pick(DIFFICULTIES);
export const asChallengeKind = pick(CHALLENGE_KINDS);
export const asScoring = pick(SCORINGS);
export const asFlagKind = pick(FLAG_KINDS);
export const asEventAccess = pick(EVENT_ACCESS);
export const asEventMode = pick(EVENT_MODES);

/** A slug as the API takes it: lower-case words joined by single hyphens. */
export const isCtfSlug = (value: string) =>
  value.length <= 120 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

// ---- Rich text --------------------------------------------------------------------------------

type RichNode = Schemas["RichNode"];
type PageNode = Schemas["PageNode"];

const pageInline = (parts: Schemas["RichInline"][]): Schemas["PageInline"][] =>
  parts.map((part) =>
    typeof part === "string"
      ? part
      : {
          text: part.text,
          ...(part.bold ? { bold: true } : {}),
          ...(part.italic ? { italic: true } : {}),
          ...(part.code ? { code: true } : {}),
          ...(part.href ? { href: part.href } : {}),
        },
  );

/**
 * A CTF rich text as the nodes of a page's rich text block: the same shape (contract 3.2), but
 * the CTF schema writes an absent mark as `null`. The pages editor's source format and the
 * `<PageBlocks>` renderer take it from here.
 */
export const toPageNodes = (nodes: readonly RichNode[]): PageNode[] =>
  nodes.map((node) =>
    node.kind === "p"
      ? { kind: "p", content: pageInline(node.content) }
      : { kind: node.kind, items: node.items.map(pageInline) },
  );

/** The editable source of a CTF rich text (@kubesec/content-editor). */
export const richSource = (nodes: readonly RichNode[] | null | undefined) =>
  richTextToSource(toPageNodes(nodes ?? []));

// ---- A challenge's texts ----------------------------------------------------------------------

/** One language of a challenge in the form: the description as editable source. */
export type ChallengeText = { title: string; description: string };
export type ChallengeTexts = Record<Locale, ChallengeText>;

/** Uzbek is the challenge itself; Russian and English are its translations (empty when absent). */
export function challengeTexts(challenge: Schemas["AdminChallenge"]): ChallengeTexts {
  const of = (locale: Locale): ChallengeText => {
    if (locale === "uz") {
      return { title: challenge.title, description: richSource(challenge.description) };
    }
    const found = challenge.translations.find((item) => item.locale === locale);
    return {
      title: found?.title ?? "",
      description: richSource(found?.description),
    };
  };
  return { uz: of("uz"), ru: of("ru"), en: of("en") };
}

/** The form's text of one language as the API takes it. */
export const toTranslation = (text: ChallengeText): Schemas["ChallengeTranslation"] => ({
  title: text.title.trim(),
  description: sourceToRichText(text.description),
});

/** A language counts as written once it has a title. */
export const isWritten = (text: ChallengeText) => text.title.trim() !== "";

/** The languages a challenge has no text in; Uzbek is never missing. */
export const missingLanguages = (translations: readonly Locale[]): Locale[] =>
  locales.filter((locale) => locale !== "uz" && !translations.includes(locale));

// ---- Hints ------------------------------------------------------------------------------------

/** A hint in the form: every text and number as the field's string. */
export type HintFields = {
  id: string | null;
  body: string;
  bodyRu: string;
  bodyEn: string;
  cost: string;
  unlockAfterMinutes: string;
};

export const emptyHint: HintFields = {
  id: null,
  body: "",
  bodyRu: "",
  bodyEn: "",
  cost: "0",
  unlockAfterMinutes: "",
};

export const hintFields = (hint: Schemas["AdminHint"]): HintFields => ({
  id: hint.id,
  body: hint.body,
  bodyRu: hint.bodyRu ?? "",
  bodyEn: hint.bodyEn ?? "",
  cost: String(hint.cost),
  unlockAfterMinutes: hint.unlockAfterMinutes == null ? "" : String(hint.unlockAfterMinutes),
});

const wholeNumber = (value: string): number | null => {
  const text = value.trim();
  return /^\d{1,9}$/.test(text) ? Number(text) : null;
};

/** The hint as the API takes it, or `null` when a field cannot be sent (no text, a bad number). */
export function toHintDraft(hint: HintFields): Schemas["HintDraft"] | null {
  const cost = wholeNumber(hint.cost);
  const wait = hint.unlockAfterMinutes.trim() === "" ? null : wholeNumber(hint.unlockAfterMinutes);
  if (hint.body.trim() === "" || cost === null) return null;
  if (hint.unlockAfterMinutes.trim() !== "" && wait === null) return null;
  return {
    ...(hint.id ? { id: hint.id } : {}),
    body: hint.body.trim(),
    bodyRu: hint.bodyRu.trim() || null,
    bodyEn: hint.bodyEn.trim() || null,
    cost,
    unlockAfterMinutes: wait,
  };
}

// ---- Scoring ----------------------------------------------------------------------------------

/**
 * What a dynamic challenge is worth after `solves` earlier solves (backend D-234):
 * `points − (points − min) × n² / decay²`, never below `min`. The editor shows a few values so
 * the curve can be judged before learners meet it.
 */
export function dynamicValue(points: number, min: number, decay: number, solves: number): number {
  if (decay <= 0) return points;
  const value = Math.ceil(points - ((points - min) * solves * solves) / (decay * decay));
  return Math.max(min, value);
}

// ---- Events -----------------------------------------------------------------------------------

/** An API time as a `datetime-local` value in Tashkent time; empty for none. */
export const localTime = (iso: string | null | undefined) => (iso ? toTashkent(iso) : "");

/** A `datetime-local` value, read as Tashkent time, as the API takes it; `null` when not a time. */
export function apiTime(local: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null;
  try {
    return fromTashkent(local);
  } catch {
    // "2026-02-31T25:00" has the shape of a time and is none.
    return null;
  }
}

/** Start and team size can change only before the event has started. */
export const hasStarted = (state: Schemas["EventState"]) =>
  state === "running" || state === "frozen" || state === "finished";

/** `[a, b, c]` with the item at `index` moved one place up (-1) or down (1). */
export function moved<T>(items: readonly T[], index: number, step: -1 | 1): T[] {
  const target = index + step;
  if (target < 0 || target >= items.length) return [...items];
  const next = [...items];
  const [item] = next.splice(index, 1);
  if (item !== undefined) next.splice(target, 0, item);
  return next;
}
