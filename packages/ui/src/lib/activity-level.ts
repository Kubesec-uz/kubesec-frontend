/** 0 = no activity … 4 = most (the API's `level`). */
export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

/** Every level, lowest first (legends). */
export const ACTIVITY_LEVELS: readonly ActivityLevel[] = [0, 1, 2, 3, 4];

/** Cell colour of each level: #161B22 → #0E4429 → #006D32 → #26A641 → #39D353 (`color.heat`). */
export const ACTIVITY_LEVEL_CLASS: Record<ActivityLevel, string> = {
  0: "bg-heat-0",
  1: "bg-heat-1",
  2: "bg-heat-2",
  3: "bg-heat-3",
  4: "bg-heat-4",
};

/** An API level as an `ActivityLevel`, clamped to 0–4. Usable on the server too. */
export const toActivityLevel = (value: number): ActivityLevel =>
  Math.min(4, Math.max(0, Math.round(value))) as ActivityLevel;
