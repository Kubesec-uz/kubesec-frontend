import type { PlayerLabels } from "../src/player.tsx";

export const LABELS: PlayerLabels = {
  player: "Visual lesson",
  stepOf: (step, total) => `Step ${step} of ${total}`,
  steps: "Steps",
  previous: "Previous",
  next: "Next step",
  goals: "What you will learn",
  goalsDone: (done, total) => `${done} of ${total} learned`,
  goalDone: "Learned",
  goalOpen: "Not yet",
  code: "Code",
  copy: "Copy",
  copied: "Copied",
  labEyebrow: "Your turn",
  lab: (title) => `Lab: ${title}`,
  completed: "Lesson completed",
  completeFailed: "Could not save",
  retry: "Try again",
  picture: (title) => `Picture: ${title}`,
  scene: {
    legend: "Legend",
    ok: "Allowed",
    blocked: "Blocked",
    warning: "Risky path",
    wall: "Policy wall",
  },
};
