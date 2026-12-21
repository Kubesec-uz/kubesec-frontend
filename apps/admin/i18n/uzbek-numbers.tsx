"use client";

import { installUzbekNumbers } from "@kubesec/i18n/intl-uz";

// At module load, so it is in place before the first render, in the browser and on the server
// (D-19.3).
installUzbekNumbers();

/** Renders nothing: it only makes the layout load the module above. */
export function UzbekNumbers() {
  return null;
}
