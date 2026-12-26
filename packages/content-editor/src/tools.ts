import type { ReactNode } from "react";
import type { BlockType, Issue } from "./blocks";
import type { EditorMessages } from "./messages";

/**
 * Something a block can point at: a quiz lesson, a lab template, a recording, a visual lesson.
 * `lang` is the language of the title where the screen around it is in another one.
 */
export type Reference = { id: string; title: string; lang?: string };

/** How an upload went: the id of the stored image, or what to show instead. */
export type UploadResult = { ok: true; id: string } | { ok: false; error: ReactNode };

/**
 * What the fields of a block need from the screen they are edited on. Nothing here is the admin
 * app's own: the web app's teacher area passes its texts, its upload and its lists the same way.
 */
export type BlockTools = {
  messages: EditorMessages;
  /** The language being edited: spelling and screen readers use it in the fields. */
  lang: string;
  /** The address of an uploaded image. */
  mediaUrl: (mediaId: string) => string;
  /** Sends a file to the API. */
  upload: (file: File) => Promise<UploadResult>;
  /** What the last check found (`checkBlocks`) or the API refused (`issuesFromPointers`). */
  issues: readonly Issue[];
  /** The block types "add" offers, in its order. */
  types: readonly BlockType[];
  /** The most blocks the text may have. */
  maxBlocks: number;
  /** Headings show their anchor (lessons and docs; an editable page has none). */
  anchors?: boolean;
  /** The quiz lessons of the course, for a quiz block. */
  quizzes?: readonly Reference[];
  /** The lab templates, for a lab link. */
  labs?: readonly Reference[];
  /** The live lessons with a recording, for a video block. */
  lectures?: readonly Reference[];
  /**
   * The visual lessons. Without the list (the API for it comes later) the block takes the id as
   * text and the server says whether it exists.
   */
  visuals?: readonly Reference[];
};
