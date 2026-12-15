"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ReactNode } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { createExport } from "@/lib/actions/exports";
import { outlineButton } from "@/lib/buttons";

/** "Eksport (CSV)": the file has the rows of the list's current filter. */
export function ExportButton({
  spec,
  children,
}: {
  spec: Schemas["ExportSpec"];
  children: ReactNode;
}) {
  return (
    <ActionButton run={() => createExport(spec)} {...outlineButton}>
      {children}
    </ActionButton>
  );
}
