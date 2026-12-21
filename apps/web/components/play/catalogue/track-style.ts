import type { Track } from "./filters";

/**
 * Each track's colour (the v2.4 Labs board): its section icon's tile and glyph, its progress bar
 * and its "Tez orada" name. The board colours five tracks with labs and five to come; a track
 * keeps its colour wherever it shows.
 */
export const TRACK_STYLE: Record<Track, { text: string; tile: string; fill: string }> = {
  "linux-basics": { text: "text-accent-hover", tile: "bg-accent-soft", fill: "bg-accent-hover" },
  "bash-scripting": { text: "text-green-light", tile: "bg-success-soft", fill: "bg-green-light" },
  git: { text: "text-warning", tile: "bg-warning-soft", fill: "bg-warning" },
  containers: { text: "text-accent", tile: "bg-accent-soft", fill: "bg-accent" },
  networking: { text: "text-green-light", tile: "bg-success-soft", fill: "bg-green-light" },
  "k8s-basics": { text: "text-accent", tile: "bg-accent-soft", fill: "bg-accent" },
  "k8s-security": { text: "text-danger", tile: "bg-danger-soft", fill: "bg-danger" },
  ansible: { text: "text-danger", tile: "bg-danger-soft", fill: "bg-danger" },
  opentofu: { text: "text-violet", tile: "bg-violet-soft", fill: "bg-violet" },
  observability: { text: "text-warning", tile: "bg-warning-soft", fill: "bg-warning" },
};

/** The tracks whose labs need full Linux machines (D-176): the board's "Tez orada" text says so. */
export const MACHINE_TRACKS: readonly Track[] = [
  "linux-basics",
  "containers",
  "networking",
  "ansible",
  "observability",
];
