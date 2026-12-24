"use client";

import { RichTextField as EditorRichTextField } from "@kubesec/content-editor";
import { useMessages } from "next-intl";

/**
 * The rich text field of the block editor (@kubesec/content-editor) with this app's texts, for
 * forms outside the block editor (a CTF challenge's description, an event's rules).
 */
export function RichTextField(props: {
  value: string;
  onChange: (value: string) => void;
  lang: string;
  error?: string;
}) {
  return <EditorRichTextField {...props} texts={useMessages().pages.richText} />;
}
