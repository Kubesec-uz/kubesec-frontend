"use client";

import {
  VisualEditor as SharedEditor,
  type VisualEditorActions,
  type VisualEditorProps,
} from "@kubesec/visual-editor";
import { localeNames } from "@/i18n/config";
import {
  discardVisualDraft,
  exportVisual,
  publishVisual,
  reloadVisual,
  restoreVisualRevision,
  returnVisual,
  saveVisualDraft,
  submitVisual,
  validateVisual,
} from "@/lib/actions/visual";
import { routes } from "@/lib/navigation";
import { useVisualTexts, visualParts } from "./visual-shared";

/** Staff do everything: also publishing and returning a draft that is in review. */
const actions: VisualEditorActions = {
  save: saveVisualDraft,
  validate: validateVisual,
  reload: reloadVisual,
  discard: discardVisualDraft,
  submit: submitVisual,
  restore: restoreVisualRevision,
  exportFile: exportVisual,
  publish: publishVisual,
  returnDraft: returnVisual,
};

/**
 * The editor of a visual lesson (`packages/visual-editor`, D-19.84) with the admin's actions,
 * addresses, texts and components.
 */
export function VisualEditor(
  props: Pick<
    VisualEditorProps,
    "id" | "slug" | "working" | "published" | "revisions" | "viewedId"
  >,
) {
  const texts = useVisualTexts();
  return (
    <SharedEditor
      {...props}
      actions={actions}
      hrefs={{
        lesson: routes.visualLesson(props.id),
        revision: (revision) => routes.visualRevision(props.id, revision),
      }}
      localeNames={localeNames}
      texts={texts}
      parts={visualParts}
    />
  );
}
