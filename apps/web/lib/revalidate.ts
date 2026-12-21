import { revalidatePath } from "next/cache";
import { locales } from "@kubesec/i18n";

/**
 * `revalidatePath` for a page in every language: pages live under `/<locale>` (D-19.10), so an
 * unprefixed path such as `/play/servers` names no page.
 */
export function revalidateLocalized(path: string, type?: "layout" | "page"): void {
  for (const locale of locales) revalidatePath(`/${locale}${path === "/" ? "" : path}`, type);
}
