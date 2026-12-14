/** Leaderboard.dc.html — /ctf. Every value is a placeholder in the design. */

export const activeCompetition = {
  name: "Cluster Escape",
  flags: "[N]",
  timeLeft: "[KUN] [SOAT]",
};

export const myCtfStats = {
  rank: "[N]",
  kube: "[N]",
  flags: "[N]",
  competitions: "[N]",
};

export type PodiumPlace = { rank: 1 | 2 | 3; name: string; kube: string };

export const podium: PodiumPlace[] = [
  { rank: 1, name: "[FOYDALANUVCHI]", kube: "[N]" },
  { rank: 2, name: "[FOYDALANUVCHI]", kube: "[N]" },
  { rank: 3, name: "[FOYDALANUVCHI]", kube: "[N]" },
];

export type BoardRow = {
  rank: string;
  /** null = the signed-in learner ("Siz"). */
  name: string | null;
  flags: string;
  labs: string;
  kube: string;
};

export const boardRows: BoardRow[] = [
  ...[4, 5, 6, 7, 8].map((rank) => ({
    rank: String(rank),
    name: "[FOYDALANUVCHI]",
    flags: "[N]",
    labs: "[N]",
    kube: "[N]",
  })),
  { rank: "[N]", name: null, flags: "[N]", labs: "[N]", kube: "[N]" },
];
