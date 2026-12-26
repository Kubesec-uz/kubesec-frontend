"use client";

import { VisualCreate as SharedCreate } from "@kubesec/visual-editor";
import { createVisual, importVisual } from "@/lib/actions/visual";
import { routes } from "@/lib/navigation";
import { useVisualTexts, visualParts } from "./visual-shared";

/** A new visual lesson by its slug, and one from an exported file (staff may import). */
export function VisualCreate() {
  const texts = useVisualTexts();
  return (
    <SharedCreate
      create={createVisual}
      importFile={importVisual}
      lessonHref={routes.visualLesson}
      texts={texts}
      parts={visualParts}
    />
  );
}
