"use client";

import type { VisualEditorMessages, VisualEditorParts } from "@kubesec/visual-editor";
import { useMessages } from "next-intl";
import { FormError } from "@/components/form-error";
import { ConfirmDialog, ReasonDialog } from "@/components/forms/ask-dialog";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";
import { Panel } from "@/components/panel";

/** The admin's own components the shared editor of visual lessons draws with. */
export const visualParts: VisualEditorParts = {
  Panel,
  Failure: FormError,
  ConfirmDialog,
  ReasonDialog,
  UnsavedGuard,
};

/** The editor's texts from the admin's messages: `visuals`, and three texts from other parts. */
export function useVisualTexts(): VisualEditorMessages {
  const messages = useMessages();
  return {
    ...messages.visuals,
    languages: messages.translations.languages,
    saving: messages.form.saving,
    richText: messages.pages.richText,
  };
}
