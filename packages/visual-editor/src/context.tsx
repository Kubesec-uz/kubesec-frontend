"use client";

import type { ActionResult } from "@kubesec/api-client/result";
import { createContext, useContext, type ComponentType, type ReactNode } from "react";
import { reader, type VisualEditorMessages } from "./messages";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  text: string;
  action: string;
};

/**
 * What the editor draws with the app's own components, so that it looks and asks as the rest of
 * the app does: the section card, the line that says why an action failed, the dialogs, and the
 * guard that asks before unsaved changes are left.
 */
export type VisualEditorParts = {
  /** A section with a heading; `id` is the id of the heading. */
  Panel: ComponentType<{ id: string; title: ReactNode; className?: string; children: ReactNode }>;
  /** Why an action did not work; nothing for `null` or a success. */
  Failure: ComponentType<{ result: ActionResult | null | undefined }>;
  /** Asks before something is done; closes itself when `run` answers `ok`. */
  ConfirmDialog: ComponentType<DialogProps & { run: () => Promise<ActionResult> }>;
  /** Asks for a text first (the note of a return). Needed only with the `returnDraft` action. */
  ReasonDialog?: ComponentType<DialogProps & { run: (reason: string) => Promise<ActionResult> }>;
  /** Asks before the page is left while `dirty`. */
  UnsavedGuard: ComponentType<{ dirty: boolean }>;
};

type Shared = { texts: VisualEditorMessages; parts: VisualEditorParts };
const Context = createContext<Shared | null>(null);

/** Gives the texts and the app's parts to everything of the editor inside. */
export function VisualEditorProvider({ texts, parts, children }: Shared & { children: ReactNode }) {
  return <Context.Provider value={{ texts, parts }}>{children}</Context.Provider>;
}

function useShared(): Shared {
  const shared = useContext(Context);
  if (!shared) throw new Error("The visual editor's components need a VisualEditorProvider");
  return shared;
}

export const useParts = () => useShared().parts;

type Part = Exclude<keyof VisualEditorMessages, "languages" | "saving" | "richText">;
/** The texts of one part of the editor: `useTexts("steps")("heading", { n: 1, total: 3 })`. */
export function useTexts<K extends Part>(part: K) {
  const texts = useShared().texts[part];
  return reader(texts as NonNullable<VisualEditorMessages[K]>);
}

/** The texts that are not under a part: the language names, "Saving…", the rich text field. */
export const useAllTexts = () => useShared().texts;
