/**
 * The texts of the refusals of the page editor and the image upload (backend D-227, D-228), under
 * `errors`. 413 and 415 have no kind of their own in the form errors, so without these they
 * would read "an error occurred".
 */
export type PageCodeText =
  "codes.pageNoDraft" | "codes.storageOff" | "codes.imageTooLarge" | "codes.imageType";

const TEXTS: Record<string, PageCodeText> = {
  "no-draft": "codes.pageNoDraft",
  "storage-off": "codes.storageOff",
  "payload-too-large": "codes.imageTooLarge",
  "unsupported-media-type": "codes.imageType",
};

/** The text of a refusal's code, or `null` when its status decides. */
export const pageCodeText = (code: string | undefined): PageCodeText | null =>
  (code && Object.hasOwn(TEXTS, code) ? TEXTS[code] : null) ?? null;
