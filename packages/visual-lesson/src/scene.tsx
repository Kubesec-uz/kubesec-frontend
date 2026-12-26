import { cn } from "@kubesec/ui/core";
import type { ReactNode } from "react";
import { NodeGlyph, topOf } from "./glyphs.tsx";
import {
  cellCenter,
  corners,
  linkShape,
  linkTurns,
  points,
  project,
  round,
  viewBox,
  type Point,
} from "./projection.ts";
import type { LinkState, NodeState, Scene, SceneGroup, Step } from "./types.ts";

export type SceneLabels = {
  /** The name of the picture, e.g. "Rasm: Avval hammasini yopamiz". */
  picture: string;
  legend: string;
  ok: string;
  blocked: string;
  warning: string;
  wall: string;
};

/**
 * State changes fade (opacity, stroke and fill only). `motion-reduce` turns that off, so with
 * reduced motion a step is simply drawn.
 */
const FADE =
  "transition-[opacity,stroke,fill] duration-slow ease-standard motion-reduce:transition-none";

const LINK_STROKE: Record<LinkState, string> = {
  ok: "stroke-green-light",
  blocked: "stroke-danger",
  warning: "stroke-warning",
  hidden: "stroke-line-stronger",
};
const LINK_FILL: Record<LinkState, string> = {
  ok: "fill-green-light",
  blocked: "fill-danger",
  warning: "fill-warning",
  hidden: "fill-line-stronger",
};
/** A second cue besides the colour: solid, long dashes, dots. */
const LINK_DASH: Record<LinkState, string | undefined> = {
  ok: undefined,
  blocked: "8 7",
  warning: "1 7",
  hidden: undefined,
};
const NODE_OPACITY: Record<NodeState, string> = {
  normal: "opacity-100",
  highlight: "opacity-100",
  dim: "opacity-35",
  hidden: "opacity-0",
};

/** The round sign in the middle of a link: a check, a cross or an exclamation mark. */
function Mark({ state, at }: { state: Exclude<LinkState, "hidden">; at: Point }) {
  const { x, y } = at;
  return (
    <>
      <circle
        cx={x}
        cy={y}
        r={10}
        strokeWidth={2}
        className={cn(
          LINK_STROKE[state],
          state === "ok" && "fill-success-soft",
          state === "blocked" && "fill-danger-soft",
          state === "warning" && "fill-warning-soft",
        )}
      />
      <path
        d={
          state === "ok"
            ? `M${round(x - 4.5)},${y} l3.2,3.2 l5.8,-6.4`
            : state === "blocked"
              ? `M${x - 4},${y - 4} l8,8 m0,-8 l-8,8`
              : `M${x},${round(y - 5.5)} v6.5 M${x},${round(y + 4.6)} v0.4`
        }
        fill="none"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={LINK_STROKE[state]}
      />
    </>
  );
}

/** The floor of a group: a platform for a namespace or a node, an outline for a cluster or zone. */
function Platform({ group, lang }: { group: SceneGroup; lang?: string }) {
  const [far, right, near, left] = corners(group.x, group.y, group.w, group.h);
  const down = (p: Point): Point => ({ x: p.x, y: round(p.y + 12.6) });
  const outline = group.kind === "cluster" || group.kind === "zone";
  const lines: ReactNode[] = [];
  if (!outline) {
    for (let i = 1; i < group.w; i += 1) {
      const a = project(group.x + i, group.y);
      const b = project(group.x + i, group.y + group.h);
      lines.push(
        <line key={`x${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgba(255,255,255,.05)" />,
      );
    }
    for (let j = 1; j < group.h; j += 1) {
      const a = project(group.x, group.y + j);
      const b = project(group.x + group.w, group.y + j);
      lines.push(
        <line key={`y${j}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgba(255,255,255,.05)" />,
      );
    }
  }
  // The name runs along the near left edge, as on the design board.
  const name = {
    x: round(left.x + (near.x - left.x) * 0.2),
    y: round(left.y + (near.y - left.y) * 0.2 + 28),
  };
  return (
    <g data-group={group.id} data-kind={group.kind}>
      {outline ? (
        <polygon
          points={points([far, right, near, left])}
          fill="none"
          className="stroke-line-stronger"
          strokeWidth={1.5}
          strokeDasharray={group.kind === "zone" ? "2 6" : "10 6"}
          strokeLinecap="round"
        />
      ) : (
        <>
          <polygon points={points([left, near, down(near), down(left)])} fill="#0A0E16" />
          <polygon points={points([right, near, down(near), down(right)])} fill="#080B12" />
          <polygon
            points={points([far, right, near, left])}
            fill={group.kind === "node" ? "#111827" : "#0E1420"}
            className="stroke-line-strong"
            strokeWidth={1}
          />
          {lines}
        </>
      )}
      <text
        x={name.x}
        y={name.y}
        transform={`rotate(30 ${name.x} ${name.y})`}
        lang={lang}
        className="fill-subtle font-mono"
        fontSize={11}
      >
        {group.label}
      </text>
    </g>
  );
}

/** A policy wall around a group: four low translucent faces with a dashed rim. */
function Wall({ group, shown }: { group: SceneGroup; shown: boolean }) {
  const [far, right, near, left] = corners(group.x, group.y, group.w, group.h);
  const up = (p: Point): Point => ({ x: p.x, y: round(p.y - 32) });
  const faces: [Point, Point][] = [
    [far, right],
    [right, near],
    [near, left],
    [left, far],
  ];
  return (
    <g
      data-wall={group.id}
      data-shown={shown}
      className={cn(FADE, shown ? "opacity-100" : "opacity-0")}
    >
      {faces.map(([a, b], i) => (
        <polygon
          key={i}
          points={points([a, b, up(b), up(a)])}
          fill="rgba(248,113,113,.07)"
          stroke="rgba(248,113,113,.6)"
          strokeWidth={1.2}
          strokeDasharray="10 3"
        />
      ))}
    </g>
  );
}

/**
 * The picture of one step: platforms, walls, nodes and links on the isometric grid. It is one
 * image for assistive technology: its name is `labels.picture` and its description the step's
 * `description`. The same scene and step always give the same markup.
 */
export function VisualScene({
  scene,
  step,
  labels,
  id,
  lang,
  langOf,
  className,
}: {
  scene: Scene;
  step: Pick<Step, "links" | "nodes" | "walls" | "description">;
  labels: Pick<SceneLabels, "picture">;
  /** Prefix of the ids inside the picture; unique on the page. */
  id: string;
  /** The language of the lesson's texts, when it is not the page's. */
  lang?: string;
  /** The language of one text when it is not `lang` (the editor's preview of a translation). */
  langOf?: (value: unknown) => string | undefined;
  className?: string;
}) {
  const centers = new Map(scene.nodes.map((node) => [node.id, cellCenter(node.x, node.y)]));
  const anchors = new Map(
    scene.nodes.map((node) => {
      const center = cellCenter(node.x, node.y);
      return [node.id, { x: center.x, y: round(center.y - topOf(node.kind)) }];
    }),
  );
  // Far things first, so that what is nearer covers them; wide groups under narrow ones.
  const groups = [...scene.groups].sort((a, b) => b.w * b.h - a.w * a.h || a.x + a.y - (b.x + b.y));
  const turns = linkTurns(scene);
  const nodes = [...scene.nodes].sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);

  return (
    <svg
      viewBox={viewBox(scene, anchors)}
      width="100%"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      lang={lang}
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-desc`}
      className={cn("block max-h-[560px]", className)}
    >
      {/* The name is the page's words around the step's title; the rest is the lesson's. */}
      <title id={`${id}-name`}>{labels.picture}</title>
      <desc id={`${id}-desc`} lang={langOf?.(step.description)}>
        {step.description}
      </desc>
      {groups.map((group) => (
        <Platform key={group.id} group={group} lang={langOf?.(group.label)} />
      ))}
      {groups.map((group) => (
        <Wall key={group.id} group={group} shown={step.walls.includes(group.id)} />
      ))}
      {nodes.map((node) => {
        const state = step.nodes[node.id] ?? "normal";
        const at = centers.get(node.id) ?? { x: 0, y: 0 };
        return (
          <g
            key={node.id}
            data-node={node.id}
            data-kind={node.kind}
            data-state={state}
            className={cn(FADE, NODE_OPACITY[state])}
          >
            <ellipse
              cx={at.x}
              cy={at.y}
              rx={36}
              ry={20.8}
              fill="none"
              strokeWidth={2}
              strokeDasharray="4 4"
              className={cn(
                "stroke-green-light",
                FADE,
                state === "highlight" ? "opacity-100" : "opacity-0",
              )}
            />
            <NodeGlyph kind={node.kind} at={at} />
            <text
              x={at.x}
              y={round(at.y + 34)}
              textAnchor="middle"
              fontSize={12}
              fontWeight={600}
              paintOrder="stroke"
              strokeWidth={3}
              strokeLinejoin="round"
              lang={langOf?.(node.label)}
              className="fill-fg stroke-base font-body"
            >
              {node.label}
            </text>
          </g>
        );
      })}
      {scene.links.map((link) => {
        const from = anchors.get(link.from);
        const to = anchors.get(link.to);
        if (!from || !to) return null;
        const state = step.links[link.id] ?? "hidden";
        const shape = linkShape(from, to, turns.get(link.id));
        return (
          <g
            key={link.id}
            data-link={link.id}
            data-state={state}
            className={cn(FADE, state === "hidden" ? "opacity-0" : "opacity-100")}
          >
            <path
              d={shape.d}
              fill="none"
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={LINK_DASH[state]}
              className={cn(FADE, LINK_STROKE[state])}
            />
            <polygon points={shape.arrow} className={cn(FADE, LINK_FILL[state])} />
            {state === "hidden" ? null : <Mark state={state} at={shape.mark} />}
            {link.label ? (
              <text
                x={round(shape.mark.x + 14)}
                y={round(shape.mark.y + 3.5)}
                fontSize={9.5}
                paintOrder="stroke"
                strokeWidth={3}
                strokeLinejoin="round"
                lang={langOf?.(link.label)}
                className="fill-muted stroke-base font-mono"
              >
                {link.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

/** What the lines and the wall mean: each with its line pattern and sign, not only its colour. */
export function SceneLegend({ labels, className }: { labels: SceneLabels; className?: string }) {
  const sample = (state: Exclude<LinkState, "hidden">) => (
    <svg width="46" height="20" viewBox="0 0 46 20" aria-hidden="true" className="shrink-0">
      <path
        d="M2,10 H44"
        fill="none"
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={LINK_DASH[state]}
        className={LINK_STROKE[state]}
      />
      <Mark state={state} at={{ x: 23, y: 10 }} />
    </svg>
  );
  const item = "text-13 text-muted flex items-center gap-2";
  return (
    <ul
      aria-label={labels.legend}
      className={cn("m-0 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0", className)}
    >
      <li className={item}>
        {sample("ok")}
        {labels.ok}
      </li>
      <li className={item}>
        {sample("blocked")}
        {labels.blocked}
      </li>
      <li className={item}>
        {sample("warning")}
        {labels.warning}
      </li>
      <li className={item}>
        <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true" className="shrink-0">
          <rect
            x="1"
            y="1"
            width="18"
            height="12"
            fill="rgba(248,113,113,.12)"
            stroke="rgba(248,113,113,.7)"
            strokeDasharray="5 2"
          />
        </svg>
        {labels.wall}
      </li>
    </ul>
  );
}
