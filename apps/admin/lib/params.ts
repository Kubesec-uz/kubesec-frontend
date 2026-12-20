import { notFound } from "next/navigation";

/**
 * Route ids are checked before any API call: core-api answers 400 to a path id it cannot parse,
 * which crashed the page (and its metadata) instead of showing the not-found page.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string) => UUID.test(value);

/** The id, or the not-found page. */
export function uuidParam(value: string): string {
  if (!isUuid(value)) notFound();
  return value;
}

/** A lab template id (`api/lab-template.schema.json`: lower-case words joined by "-", 3–64). */
const TEMPLATE_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const isTemplateId = (value: string) =>
  value.length >= 3 && value.length <= 64 && TEMPLATE_ID.test(value);

/** The template id, or the not-found page. */
export function templateParam(value: string): string {
  if (!isTemplateId(value)) notFound();
  return value;
}
