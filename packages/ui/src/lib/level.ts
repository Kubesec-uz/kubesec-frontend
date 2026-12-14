export type CourseLevel = 1 | 2 | 3;

/** The design writes course level as three glyph bars: ▮▯▯ / ▮▮▯ / ▮▮▮. */
export function levelGlyphs(level: CourseLevel): string {
  return "▮".repeat(level) + "▯".repeat(3 - level);
}
