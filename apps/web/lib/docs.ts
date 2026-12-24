import "server-only";
import type { Schemas } from "@kubesec/api-client";
import { notFound } from "next/navigation";
import { cache } from "react";
import { load } from "@/lib/api";
import { isSlug } from "@/lib/params";

export type DocNode = Schemas["DocTreeNode"];

/** The docs tree is at most this deep (backend D-243), so a path has at most as many parts. */
const MAX_DEPTH = 4;

/**
 * The path of a docs page from the address's segments ("xavfsizlik", "network-policy"), or the
 * not-found page when it cannot name one: checked before the API is asked.
 */
export function docPathParam(segments: string[]): string {
  if (segments.length === 0 || segments.length > MAX_DEPTH || !segments.every(isSlug)) notFound();
  return segments.join("/");
}

/** The tree in the page's language: published pages only. Asked for once per request. */
export const getDocsTree = cache(() => load((api) => api.GET("/api/v1/docs")));

/** A page by its path. The answer says where the page lives now (`redirectTo`) for an old one. */
export const getDocPage = cache((path: string) =>
  load((api) => api.GET("/api/v1/docs/page", { params: { query: { path } } })),
);

/** The sections above the page with `path`, outermost first; empty when the tree has no such page. */
export function sectionsAbove(tree: DocNode[], path: string): DocNode[] {
  for (const node of tree) {
    if (node.kind === "page") {
      if (node.path === path) return [];
      continue;
    }
    if (node.children.some((child) => child.kind === "page" && child.path === path)) return [node];
    const below = sectionsAbove(
      node.children.filter((child) => child.kind === "section"),
      path,
    );
    if (below.length > 0) return [node, ...below];
  }
  return [];
}

/** Every page of the tree, in reading order. */
export function pagesOf(tree: DocNode[]): DocNode[] {
  return tree.flatMap((node) => (node.kind === "page" ? [node] : pagesOf(node.children)));
}
