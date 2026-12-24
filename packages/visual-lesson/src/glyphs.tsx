import type { ReactNode } from "react";
import { points, round, TILE_X, TILE_Y, type Point } from "./projection.ts";
import type { NodeKind } from "./types.ts";

/*
 * How each kind of node is drawn. A kind has a body (a block, a drum, a plate or a round badge)
 * and a pictogram, so two kinds never differ by colour alone. The face colours are the design
 * board's (VisualLesson.dc.html) and its neighbours in the same darkness; they are not tokens.
 */

type Faces = { top: string; left: string; right: string };
const BLUE: Faces = { top: "#1E3A8A", left: "#132552", right: "#0F1D40" };
const STEEL: Faces = { top: "#334155", left: "#1E293B", right: "#172033" };
const TEAL: Faces = { top: "#115E59", left: "#0B3F3C", right: "#082F2D" };
const AMBER: Faces = { top: "#3B2A0A", left: "#2A1E08", right: "#211806" };
const VIOLET: Faces = { top: "#3B2F7A", left: "#281F57", right: "#1F1845" };

type Body =
  | { shape: "block"; faces: Faces; half: number; height: number }
  | { shape: "drum"; faces: Faces; half: number; height: number }
  | { shape: "plate" }
  | { shape: "badge" };

const BODIES: Record<NodeKind, Body> = {
  pod: { shape: "block", faces: BLUE, half: 22, height: 24 },
  process: { shape: "block", faces: STEEL, half: 18, height: 16 },
  service: { shape: "block", faces: TEAL, half: 22, height: 14 },
  ingress: { shape: "block", faces: TEAL, half: 22, height: 24 },
  dns: { shape: "block", faces: AMBER, half: 22, height: 24 },
  node: { shape: "block", faces: STEEL, half: 26, height: 10 },
  database: { shape: "drum", faces: BLUE, half: 20, height: 22 },
  volume: { shape: "drum", faces: STEEL, half: 20, height: 12 },
  file: { shape: "block", faces: STEEL, half: 18, height: 5 },
  configmap: { shape: "block", faces: VIOLET, half: 18, height: 5 },
  secret: { shape: "block", faces: AMBER, half: 18, height: 5 },
  namespace: { shape: "plate" },
  internet: { shape: "badge" },
  user: { shape: "badge" },
  serviceaccount: { shape: "badge" },
  role: { shape: "badge" },
  policy: { shape: "badge" },
};

const BADGE_RISE = 20;
const BADGE_RADIUS = 19;

/** How far above the floor a link leaves or reaches a node of this kind. */
export function topOf(kind: NodeKind): number {
  const body = BODIES[kind];
  if (body.shape === "badge") return BADGE_RISE + BADGE_RADIUS;
  if (body.shape === "plate") return 10;
  return body.height + 12;
}

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

/** Pictograms on a 24 px square, drawn as outlines. */
const ICONS: Record<NodeKind, string> = {
  pod: "M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9",
  service: `${circle(12, 5, 2)} ${circle(5.5, 18, 2)} ${circle(18.5, 18, 2)} M12 7v4 M12 11l-5.5 5 M12 11l5.5 5`,
  namespace: "M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
  node: "M4 5h16v6H4z M4 13h16v6H4z M7.5 8h1 M7.5 16h1",
  internet: `${circle(12, 12, 9)} M3 12h18 M12 3c-4 4-4 14 0 18 M12 3c4 4 4 14 0 18`,
  user: `${circle(12, 8, 3.5)} M5 20c0-4 3-6 7-6s7 2 7 6`,
  file: "M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6",
  process: "M4 5h16v14H4z M8 10l3 2.5L8 15 M13 15h3",
  database:
    "M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3z M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6 M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3",
  dns: `${circle(12, 12, 4)} M16 12v1.5a2.5 2.5 0 005 0V12a9 9 0 10-3.5 7.1`,
  ingress: "M3 12h11 M10 8l4 4-4 4 M14 4h6v16h-6",
  policy: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M9 12l2 2 4-4",
  secret: `${circle(8, 15, 4)} M11 12l9-9 M17 6l3 3 M14 9l2 2`,
  configmap: `M4 7h10 M18 7h2 M4 12h4 M12 12h8 M4 17h12 ${circle(16, 7, 2)} ${circle(10, 12, 2)} ${circle(18, 17, 2)}`,
  serviceaccount: `M3 5h18v14H3z ${circle(9, 11, 2.2)} M5.5 16c.5-2 2-2.8 3.5-2.8s3 .8 3.5 2.8 M15 10h4 M15 14h4`,
  role: "M9 6h11 M9 12h11 M9 18h11 M4 6l1 1 2-2 M4 12l1 1 2-2 M4 18l1 1 2-2",
  volume: "M4 14l3-9h10l3 9v5H4z M4 14h16 M16 17h1",
};

/** The pictogram of a kind, `size` px wide, centred on a point. For the editor's lists too. */
export function KindIcon({
  kind,
  at,
  size = 16,
}: {
  kind: NodeKind;
  at: Point;
  size?: number;
}): ReactNode {
  const scale = round((size / 24) * 100) / 100;
  return (
    <path
      d={ICONS[kind]}
      transform={`translate(${round(at.x - size / 2)} ${round(at.y - size / 2)}) scale(${scale})`}
      fill="none"
      className="stroke-body-alt"
      strokeWidth={round(1.5 / scale)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function Block({
  at,
  faces,
  half,
  height,
}: {
  at: Point;
  faces: Faces;
  half: number;
  height: number;
}) {
  const depth = round((half * TILE_Y) / TILE_X);
  const base = {
    left: { x: at.x - half, y: at.y },
    right: { x: at.x + half, y: at.y },
    near: { x: at.x, y: round(at.y + depth) },
    far: { x: at.x, y: round(at.y - depth) },
  };
  const up = (p: Point): Point => ({ x: p.x, y: round(p.y - height) });
  return (
    <>
      <polygon
        points={points([up(base.left), up(base.near), base.near, base.left])}
        fill={faces.left}
      />
      <polygon
        points={points([up(base.right), up(base.near), base.near, base.right])}
        fill={faces.right}
      />
      <polygon
        points={points([up(base.far), up(base.right), up(base.near), up(base.left)])}
        fill={faces.top}
      />
    </>
  );
}

function Drum({
  at,
  faces,
  half,
  height,
}: {
  at: Point;
  faces: Faces;
  half: number;
  height: number;
}) {
  const depth = round((half * TILE_Y) / TILE_X);
  return (
    <>
      <path
        d={`M${at.x - half},${round(at.y - height)} v${height} a${half},${depth} 0 0 0 ${2 * half},0 v${-height} z`}
        fill={faces.left}
      />
      <ellipse cx={at.x} cy={round(at.y - height)} rx={half} ry={depth} fill={faces.top} />
    </>
  );
}

/** The drawing of one node, standing on the middle of its cell. */
export function NodeGlyph({ kind, at }: { kind: NodeKind; at: Point }): ReactNode {
  const body = BODIES[kind];
  if (body.shape === "badge") {
    const centre = { x: at.x, y: at.y - BADGE_RISE };
    return (
      <>
        <ellipse cx={at.x} cy={at.y + 6} rx={16} ry={5} className="fill-code" opacity={0.7} />
        <circle
          cx={centre.x}
          cy={centre.y}
          r={BADGE_RADIUS}
          className="fill-surface stroke-line-stronger"
          strokeWidth={1.5}
        />
        <KindIcon kind={kind} at={centre} size={20} />
      </>
    );
  }
  if (body.shape === "plate") {
    const half = 24;
    const depth = round((half * TILE_Y) / TILE_X);
    return (
      <>
        <polygon
          points={points([
            { x: at.x, y: round(at.y - depth) },
            { x: at.x + half, y: at.y },
            { x: at.x, y: round(at.y + depth) },
            { x: at.x - half, y: at.y },
          ])}
          className="fill-surface stroke-line-stronger"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />
        <KindIcon kind={kind} at={at} size={16} />
      </>
    );
  }
  const top = { x: at.x, y: at.y - body.height };
  return (
    <>
      {body.shape === "drum" ? <Drum at={at} {...body} /> : <Block at={at} {...body} />}
      <circle cx={top.x} cy={top.y} r={9.5} className="fill-code" opacity={0.75} />
      <KindIcon kind={kind} at={top} size={13} />
    </>
  );
}
