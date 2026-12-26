import type { Schemas } from "@kubesec/api-client";
import { isLocale, type Locale } from "@kubesec/i18n";

/**
 * The teacher's area (step 21): what its pages, forms and actions share. Nothing here asks the
 * API; core-api decides who may read and write (`/teach`, backend D-242, D-255 to D-259).
 */

export type Revision = Schemas["Revision"];
/** Where a text stands for its author: the API's states, and `returned` (a draft with a note). */
export type TextState = Schemas["LocaleState"] | Schemas["RevisionState"] | "returned";

/** Badge tone of a state. */
export const stateTone = {
  missing: "muted",
  draft: "muted",
  submitted: "blue",
  returned: "warning",
  published: "green",
  superseded: "muted",
} as const satisfies Record<TextState, string>;

/** A working copy's state as its author reads it: a draft with a reviewer's note was returned. */
export const draftState = (draft: {
  state: Schemas["RevisionState"];
  reviewNote?: string | null;
}): TextState => (draft.state === "draft" && draft.reviewNote ? "returned" : draft.state);

/** The choices of "no work for N days" on the teacher's home; the API's default is 7. */
export const STUCK_DAYS = [3, 7, 14, 30] as const;
export const DEFAULT_STUCK_DAYS = 7;

/** `?days=` of the teacher's home: one of the choices, else the default. */
export function stuckDays(value: string | undefined): (typeof STUCK_DAYS)[number] {
  const days = Number(value);
  return STUCK_DAYS.find((choice) => choice === days) ?? DEFAULT_STUCK_DAYS;
}

/** `?lang=` of the editor: one of the three languages, Uzbek without it. */
export const editedLocale = (value: string | undefined): Locale => (isLocale(value) ? value : "uz");

/** One line per item, as the goals of a lesson are written. */
export const linesOf = (value: string): string[] =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** A lesson's name in a list: its title in the page's language, else Uzbek, else any, else its slug. */
export function lessonTitle(
  lesson: Pick<Schemas["TeacherLesson"], "locales" | "slug">,
  locale: Locale,
): { title: string; lang: Locale | undefined } {
  for (const language of [locale, "uz", "ru", "en"] as const) {
    const title = lesson.locales[language].title;
    if (title) return { title, lang: language };
  }
  return { title: lesson.slug, lang: undefined };
}

const MEDIA_ID = /\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/** Where this app serves an uploaded image (`app/api/media/[id]/route.ts`). */
export const mediaHref = (id: string) => `/api/media/${id}`;

/**
 * The API names a photo by a path on its own origin (`/api/v1/media/{id}`), which the browser
 * cannot reach: the same image through this app. `null` for anything that is not such a path.
 */
export function photoHref(url: string | null | undefined): string | null {
  const id = url ? MEDIA_ID.exec(url)?.[1] : null;
  return id ? mediaHref(id) : null;
}

/** A teacher page's address as the API takes it (backend D-259). */
export const TEACHER_SLUG = /^[a-z0-9][a-z0-9-]{2,40}$/;
export const BIO_MAX = 1000;

/** A lab template id (the assignment form sends it as `targetId`). */
export const LAB_ID = /^[a-z0-9][a-z0-9-]{0,119}$/;

/** A source of a lesson: a title and an https address. */
export const isSource = (source: Schemas["Source"]) =>
  source.title.trim() !== "" && /^https:\/\/[^\s/]+/i.test(source.url.trim());
export const isToolVersion = (tool: Schemas["ToolVersion"]) =>
  tool.tool.trim() !== "" && tool.version.trim() !== "";

/**
 * SLOT for the visual lesson editor of the teacher's area. The editor component is built in
 * another part of step 21 and is not merged here yet, so a visual lesson is listed with its
 * state and opens nothing, and "new visual lesson" is not offered. When the editor is merged:
 * give it pages under `/teach/content/visual/…` over `/api/v1/teach/visual-lessons/…`, and set
 * these two addresses. The list (`components/teach/visual-lessons.tsx`) and the drafts of the
 * teacher's home (`app/[locale]/(app)/teach/page.tsx`) then link by themselves.
 */
export const visualEditor: {
  /** The editor of one visual lesson. */
  lesson: (id: string) => string;
  /** The form of a new visual lesson. */
  create: string;
} | null = null;
