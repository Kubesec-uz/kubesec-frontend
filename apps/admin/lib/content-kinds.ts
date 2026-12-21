/** The content kinds the counters name (`translations.kinds`); another kind shows as the API wrote it. */
export const CONTENT_KINDS = ["course", "module", "lesson", "labTemplate", "visualLesson"] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

export const isContentKind = (kind: string): kind is ContentKind =>
  (CONTENT_KINDS as readonly string[]).includes(kind);
