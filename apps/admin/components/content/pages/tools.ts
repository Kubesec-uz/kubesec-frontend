import type { ActionResult } from "@kubesec/api-client/result";
import type { Locale } from "@/i18n/config";
import type { Issue } from "@/lib/page-blocks";

/** What the fields of a block need from the page they are edited on. */
export type BlockTools = {
  /** The language being edited: spelling and screen readers use it in the fields. */
  lang: Locale;
  /** The address of an uploaded image. */
  mediaUrl: (mediaId: string) => string;
  /** Sends a file to the API and answers the id of the stored image. */
  upload: (file: File) => Promise<ActionResult<{ id: string }>>;
  /** What the last check found (lib/page-blocks.ts `checkPage`). */
  issues: readonly Issue[];
};
