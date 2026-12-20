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
