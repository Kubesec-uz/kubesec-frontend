/*
 * The grid of a scene on the screen. A cell is a square of the floor seen from above at 30°:
 * `x` runs down to the right, `y` down to the left, so (0, 0) is the far corner (the design
 * board's VisualLesson picture uses the same 36 px tile).
 */
import type { Scene } from "./types.ts";

/** Half the width and half the height of one cell's diamond. */
export const TILE_X = 31.2;
export const TILE_Y = 18;

export type Point = { x: number; y: number };

/** One decimal: the same document always gives the same markup. */
export const round = (value: number) => Math.round(value * 10) / 10 + 0;

/** A point of the grid (cell corners are whole numbers) in screen units. */
export const project = (x: number, y: number): Point => ({
  x: round((x - y) * TILE_X),
  y: round((x + y) * TILE_Y),
});

/** The middle of a cell's floor. */
export const cellCenter = (x: number, y: number): Point => project(x + 0.5, y + 0.5);

/** `points` of a polygon. */
export const points = (list: Point[]) => list.map((p) => `${p.x},${p.y}`).join(" ");

/** The four corners of a rectangle of cells: far, right, near, left. */
export function corners(x: number, y: number, w: number, h: number): [Point, Point, Point, Point] {
  return [project(x, y), project(x + w, y), project(x + w, y + h), project(x, y + h)];
}

export type LinkShape = {
  /** The curve, from the top of one node to the top of the other. */
  d: string;
  /** Where the state mark sits: the middle of the curve. */
  mark: Point;
  /** The highest point the curve may reach. */
  control: Point;
  /** The arrowhead at the target, as `points`. */
  arrow: string;
};

/** Where along its arc a link carries its mark: links from one node take turns, so the marks
 * of a fan of links do not pile up. */
const MARK_AT = [0.5, 0.34, 0.66];

/**
 * An arc between two anchors that rises above both, as on the design board. `turn` is the
 * link's place among the links that leave the same node.
 */
export function linkShape(from: Point, to: Point, turn = 0): LinkShape {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const control = {
    x: round((from.x + to.x) / 2),
    y: round(Math.min(from.y, to.y) - 18 - distance * 0.16),
  };
  const t = MARK_AT[turn % MARK_AT.length] ?? 0.5;
  const along = (a: number, c: number, b: number) =>
    round((1 - t) * (1 - t) * a + 2 * t * (1 - t) * c + t * t * b);
  const mark = { x: along(from.x, control.x, to.x), y: along(from.y, control.y, to.y) };
  // The direction in which the curve arrives.
  const angle = Math.atan2(to.y - control.y, to.x - control.x);
  const rotate = (dx: number, dy: number): Point => ({
    x: round(to.x + dx * Math.cos(angle) - dy * Math.sin(angle)),
    y: round(to.y + dx * Math.sin(angle) + dy * Math.cos(angle)),
  });
  return {
    d: `M${from.x},${from.y} Q${control.x},${control.y} ${to.x},${to.y}`,
    mark,
    control,
    arrow: points([to, rotate(-10, -4.5), rotate(-10, 4.5)]),
  };
}

/** The place of each link among the links that leave the same node, by link id. */
export function linkTurns(scene: Scene): Map<string, number> {
  const seen = new Map<string, number>();
  const turns = new Map<string, number>();
  for (const link of scene.links) {
    const turn = seen.get(link.from) ?? 0;
    turns.set(link.id, turn);
    seen.set(link.from, turn + 1);
  }
  return turns;
}

/** The `viewBox` that holds the whole scene with its labels and arcs. */
export function viewBox(scene: Scene, anchors: Map<string, Point>): string {
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  const take = (x: number, y: number) => {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  };
  for (const group of scene.groups) {
    for (const corner of corners(group.x, group.y, group.w, group.h)) {
      // A wall rises above the platform; its side and name lie below it.
      take(corner.x, corner.y - 34);
      take(corner.x, corner.y + 34);
    }
  }
  for (const node of scene.nodes) {
    const center = cellCenter(node.x, node.y);
    take(center.x - 52, center.y - 62);
    take(center.x + 52, center.y + 44);
  }
  for (const link of scene.links) {
    const from = anchors.get(link.from);
    const to = anchors.get(link.to);
    if (!from || !to) continue;
    const { control } = linkShape(from, to);
    // The curve stays below the middle of its ends and its control point.
    take(control.x, (control.y + Math.min(from.y, to.y)) / 2 - 16);
  }
  if (left === Infinity) return "0 0 100 100";
  const pad = 14;
  return [left - pad, top - pad, right - left + 2 * pad, bottom - top + 2 * pad]
    .map(round)
    .join(" ");
}
