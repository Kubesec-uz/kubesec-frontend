import type { Schemas } from "@kubesec/api-client";

export type Difficulty = Schemas["Difficulty"];
export type LabStatus = Schemas["CatalogueLabStatus"];
export type Track = Schemas["Track"];
export type CatalogueLab = Schemas["CatalogueLab"];

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];
export const STATUSES: LabStatus[] = ["new", "in_progress", "passed"];

/** The catalogue's filters; they live in the address (`?q=&difficulty=&status=&track=`). */
export type Filters = {
  q: string;
  difficulty: Difficulty | null;
  status: LabStatus | null;
  track: Track | null;
};

export const NO_FILTERS: Filters = { q: "", difficulty: null, status: null, track: null };

type Params = { get(name: string): string | null };

const pick = <T extends string>(value: string | null, allowed: readonly T[]): T | null =>
  allowed.find((item) => item === value) ?? null;

/** Reads the filters from the address; an unknown value is no filter. */
export function readFilters(params: Params, tracks: readonly Track[]): Filters {
  return {
    q: (params.get("q") ?? "").slice(0, 100),
    difficulty: pick(params.get("difficulty"), DIFFICULTIES),
    status: pick(params.get("status"), STATUSES),
    track: pick(params.get("track"), tracks),
  };
}

/** The query string of `filters` (without "?"), in a fixed order; empty without filters. */
export function filterQuery(filters: Filters): string {
  const query = new URLSearchParams();
  const q = filters.q.trim();
  if (q) query.set("q", q);
  if (filters.difficulty) query.set("difficulty", filters.difficulty);
  if (filters.status) query.set("status", filters.status);
  if (filters.track) query.set("track", filters.track);
  return query.toString();
}

/** Whether a search, difficulty or status narrows the labs (a track only picks a section). */
export const narrows = (filters: Filters) =>
  filters.q.trim() !== "" || filters.difficulty !== null || filters.status !== null;

/**
 * Whether a lab passes the search, difficulty and status. The search looks at the title, the
 * description and the tags, case-insensitively (Uzbek rules).
 */
export function matches(lab: CatalogueLab, filters: Filters): boolean {
  if (filters.difficulty && lab.difficulty !== filters.difficulty) return false;
  if (filters.status && lab.status !== filters.status) return false;
  const needle = filters.q.trim().toLocaleLowerCase("uz");
  if (!needle) return true;
  return [lab.title, lab.description, ...lab.tags].some((text) =>
    text.toLocaleLowerCase("uz").includes(needle),
  );
}
