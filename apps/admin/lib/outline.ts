import type { Schemas } from "@kubesec/api-client";

/** The order of a course's modules and lessons, as `PUT …/outline` takes it. */
export type Outline = Schemas["ModuleOrder"][];
export type Step = -1 | 1;

export const outlineOf = (modules: Schemas["AdminModule"][]): Outline =>
  modules.map(({ id, lessons }) => ({ id, lessons: lessons.map((lesson) => lesson.id) }));

/** Swaps an item with its neighbour; the same list when there is none. */
export function swap<T>(items: T[], from: number, step: Step): T[] {
  const to = from + step;
  const [a, b] = [items[from], items[to]];
  if (a === undefined || b === undefined) return items;
  const copy = [...items];
  copy[from] = b;
  copy[to] = a;
  return copy;
}

export const moveModule = (outline: Outline, id: string, step: Step): Outline =>
  swap(
    outline,
    outline.findIndex((module) => module.id === id),
    step,
  );

/** Moves a lesson one place; past the edge of its module it goes to the next or previous one. */
export function moveLesson(outline: Outline, lesson: string, step: Step): Outline {
  const at = outline.findIndex((module) => module.lessons.includes(lesson));
  const parent = outline[at];
  if (!parent) return outline;
  const moved = swap(parent.lessons, parent.lessons.indexOf(lesson), step);
  if (moved !== parent.lessons) {
    return outline.map((item, i) => (i === at ? { ...item, lessons: moved } : item));
  }
  if (!outline[at + step]) return outline;
  return outline.map((item, i) => {
    if (i === at) return { ...item, lessons: item.lessons.filter((id) => id !== lesson) };
    if (i !== at + step) return item;
    return { ...item, lessons: step === 1 ? [lesson, ...item.lessons] : [...item.lessons, lesson] };
  });
}
