import type { Schemas } from "@kubesec/api-client";
import { isLocale, type Locale } from "@/i18n/config";

/**
 * The texts of lessons and docs pages (step 21): what the editor, its page and its actions share.
 * `kind` is the word in the API's paths (`/admin/content/{kind}/{id}/{locale}`).
 */
export const CONTENT_KINDS = ["lessons", "docs"] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

export type Revision = Schemas["Revision"];
export type LocaleState = Schemas["LocaleState"];

/** The owner of a review item, as the paths name it. */
export const kindOfOwner = (owner: Schemas["OwnerKind"]): ContentKind =>
  owner === "lesson" ? "lessons" : "docs";

/** `?lang=` of an editor page: one of the three languages, Uzbek without it. */
export const editedLocale = (value: string | undefined): Locale => (isLocale(value) ? value : "uz");

/** A lesson's or page's state in one language, as its badge shows it. */
export function stateOf(detail: {
  working?: Revision | null;
  published?: Revision | null;
}): LocaleState {
  if (detail.working?.state === "submitted") return "submitted";
  if (detail.published) return "published";
  return detail.working ? "draft" : "missing";
}

/** One line per item, as the goals of a lesson are written. */
export const linesOf = (value: string): string[] =>
  value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** A docs slug as the API takes it (lower-case words joined by "-"). */
export const DOC_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

type DocNode = Schemas["AdminDocNode"];

/** A section's or page's name in a language, falling back on Uzbek, then on any language. */
export function nodeTitle(node: DocNode, locale: Locale): string | null {
  if (node.kind === "section") {
    return node.names?.[locale]?.title ?? node.names?.uz?.title ?? null;
  }
  const { locales } = node;
  return (
    locales?.[locale].title ?? locales?.uz.title ?? locales?.ru.title ?? locales?.en.title ?? null
  );
}

/** The node and the sections above it, from the top; `null` when the tree has no such node. */
export function trailOf(tree: readonly DocNode[], id: string): DocNode[] | null {
  for (const node of tree) {
    if (node.id === id) return [node];
    const below = trailOf(node.children, id);
    if (below) return [node, ...below];
  }
  return null;
}

/**
 * The address of the sections above a page in one language: each section's slug there, else its
 * Uzbek one (backend D-243). Empty for a page at the top.
 */
export const sectionPath = (sections: readonly DocNode[], locale: Locale): string =>
  sections
    .map((section) => section.names?.[locale]?.slug ?? section.names?.uz?.slug ?? "")
    .filter(Boolean)
    .join("/");

/** How deep the tree may be (backend D-243). */
export const DOC_LEVELS = 4;

/** How many levels a node and everything under it take. */
export const depthOf = (node: DocNode): number => 1 + Math.max(0, ...node.children.map(depthOf));

/**
 * Whether the API would delete the node: it has nothing under it and nothing of it was ever
 * published (contract 4).
 */
export function deletable(node: DocNode): boolean {
  if (node.children.length > 0) return false;
  const { locales } = node;
  if (!locales) return true;
  return [locales.uz, locales.ru, locales.en].every(
    (language) => language.state !== "published" && !language.publishedNumber,
  );
}

/** Every section with its depth (1 at the top), in reading order: where a node can be moved to. */
export function sectionsOf(
  tree: readonly DocNode[],
  depth = 1,
): { node: DocNode; depth: number }[] {
  return tree.flatMap((node) =>
    node.kind === "section" ? [{ node, depth }, ...sectionsOf(node.children, depth + 1)] : [],
  );
}

/** A lesson's place in its course, for the module and order fields. */
export function placeOf(modules: readonly Schemas["AdminModule"][], lesson: string) {
  for (const part of modules) {
    const index = part.lessons.findIndex((item) => item.id === lesson);
    if (index !== -1) return { moduleId: part.id, order: index + 1 };
  }
  return null;
}

/** The course's order with the lesson at `order` (from 1) of `moduleId`. */
export function withPlace(
  modules: readonly Schemas["AdminModule"][],
  lesson: string,
  moduleId: string,
  order: number,
): Schemas["ModuleOrder"][] {
  return modules.map((part) => {
    const others = part.lessons.map((item) => item.id).filter((id) => id !== lesson);
    if (part.id !== moduleId) return { id: part.id, lessons: others };
    const at = Math.min(Math.max(order, 1), others.length + 1) - 1;
    return { id: part.id, lessons: [...others.slice(0, at), lesson, ...others.slice(at)] };
  });
}
