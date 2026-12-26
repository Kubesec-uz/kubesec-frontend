"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import {
  VisualCreate as SharedCreate,
  VisualEditor as SharedEditor,
  VisualPreview as SharedPreview,
  type VisualEditorActions,
  type VisualEditorMessages,
  type VisualEditorParts,
  type VisualEditorProps,
} from "@kubesec/visual-editor";
import { localeNames, type Locale } from "@kubesec/i18n";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@kubesec/ui";
import { useLocale, useMessages, useTranslations } from "next-intl";
import { useState, type ComponentProps } from "react";
import { FormError } from "@/components/form-error";
import { Panel } from "@/components/teach/panel";
import { UnsavedGuard } from "@/components/teach/unsaved-guard";
import {
  createTeacherVisual,
  discardTeacherVisual,
  exportTeacherVisual,
  reloadTeacherVisual,
  restoreTeacherVisual,
  saveTeacherVisual,
  submitTeacherVisual,
  validateTeacherVisual,
} from "@/lib/actions/teach-visual";
import { localizedHref, routes } from "@/lib/routes";

/**
 * The editor of visual lessons (`@kubesec/visual-editor`, D-19.84) inside the teacher's area,
 * with this app's actions, addresses, texts and components (D-19.85). A teacher saves, checks,
 * sends to review, restores and exports. Publishing, returning and importing are staff's: their
 * actions are not passed, so the package draws no button, dialog or form for them.
 */
const actions: VisualEditorActions = {
  save: saveTeacherVisual,
  validate: validateTeacherVisual,
  reload: reloadTeacherVisual,
  discard: discardTeacherVisual,
  submit: submitTeacherVisual,
  restore: restoreTeacherVisual,
  exportFile: exportTeacherVisual,
};

/** Asks before something is done; stays open with the reason when the action is refused. */
function ConfirmDialog({
  open,
  onOpenChange,
  title,
  text,
  action,
  run,
}: ComponentProps<VisualEditorParts["ConfirmDialog"]>) {
  const t = useTranslations("teach.unsaved");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setResult(null);
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{text}</DialogDescription>
        <FormError result={result} />
        <div className="flex flex-wrap justify-end gap-2.5">
          <DialogClose asChild>
            <Button type="button" variant="outline" size="md">
              {t("cancel")}
            </Button>
          </DialogClose>
          <Button
            type="button"
            size="md"
            loading={pending}
            onClick={async () => {
              setPending(true);
              const answer = await run();
              setPending(false);
              if (answer.ok) {
                setResult(null);
                onOpenChange(false);
              } else setResult(answer);
            }}
          >
            {action}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const parts: VisualEditorParts = { Panel, Failure: FormError, ConfirmDialog, UnsavedGuard };

/** The editor's texts: the admin panel's words, kept in this app's messages. */
function useVisualTexts(): VisualEditorMessages {
  const messages = useMessages();
  return { ...messages.visualEditor, richText: messages.contentBlocks.richText };
}

/**
 * The package opens its addresses with Next's own router and <Link>, which know nothing of
 * languages: they get the address with the page's language in it.
 */
function useLocalized() {
  const locale = useLocale() as Locale;
  return (path: string) => localizedHref(locale, path);
}

export function TeacherVisualEditor(
  props: Pick<
    VisualEditorProps,
    "id" | "slug" | "working" | "published" | "revisions" | "viewedId"
  >,
) {
  const texts = useVisualTexts();
  const href = useLocalized();
  return (
    <SharedEditor
      {...props}
      actions={actions}
      hrefs={{
        lesson: href(routes.teachVisual(props.id)),
        revision: (revision) => href(routes.teachVisualRevision(props.id, revision)),
      }}
      localeNames={localeNames}
      texts={texts}
      parts={parts}
    />
  );
}

/** A new visual lesson by its slug. There is no import: the API has none for a teacher. */
export function TeacherVisualCreate() {
  const texts = useVisualTexts();
  const href = useLocalized();
  return (
    <SharedCreate
      create={createTeacherVisual}
      lessonHref={(id) => href(routes.teachVisual(id))}
      texts={texts}
      parts={parts}
    />
  );
}

/**
 * The player as readers get it, with the editor's words for it. `named`: what tells this player
 * from the editor's own preview on the same page (two navigations may not share a name).
 */
export function TeacherVisualPreview({
  named,
  ...props
}: Omit<ComponentProps<typeof SharedPreview>, "texts"> & { named?: string }) {
  const player = useMessages().visualEditor.player;
  return (
    <SharedPreview
      {...props}
      texts={named ? { ...player, steps: `${player.steps}: ${named}` } : player}
    />
  );
}
