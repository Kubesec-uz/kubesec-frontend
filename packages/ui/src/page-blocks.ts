/*
 * The data side of <PageBlocks>: block types, grouping and the link rule, without React. The
 * admin editor's logic and its tests (Node environment) import from this entry.
 */
export * from "./lib/page-blocks";
export { isSafeHref, isSitePath } from "./lib/safe-href";
