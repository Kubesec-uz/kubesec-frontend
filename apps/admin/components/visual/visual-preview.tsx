"use client";

import { VisualPreview as SharedPreview } from "@kubesec/visual-editor";
import { useMessages } from "next-intl";
import type { ComponentProps } from "react";

/** The player as readers get it, with the admin's words for it. */
export function VisualPreview(props: Omit<ComponentProps<typeof SharedPreview>, "texts">) {
  return <SharedPreview {...props} texts={useMessages().visuals.player} />;
}
