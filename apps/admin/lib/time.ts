/** Uzbekistan has one time zone and no summer time. */
const TASHKENT = { offset: "+05:00", ms: 5 * 60 * 60 * 1000 } as const;

/** The value of a `datetime-local` field ("2026-12-16T09:30"), read as Tashkent time. */
export const fromTashkent = (local: string): string =>
  new Date(`${local}:00${TASHKENT.offset}`).toISOString();

/** An API time as the value of a `datetime-local` field. */
export const toTashkent = (iso: string): string =>
  new Date(Date.parse(iso) + TASHKENT.ms).toISOString().slice(0, 16);
