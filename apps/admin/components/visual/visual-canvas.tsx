"use client";

import { cn } from "@kubesec/ui";
import {
  KindIcon,
  stepStates,
  type DataStep,
  type Language,
  type LinkState,
  type NodeState,
  type VisualData,
} from "@kubesec/visual-lesson";
import { useTranslations } from "next-intl";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/** One cell of the editor's grid, in pixels. The canvas scrolls inside its box when it is wider. */
export const CELL = 64;

export type Selection = { type: "node" | "group" | "link"; id: string } | null;
/** What a click in the picture does: arrange the scene, draw a link, or set a step's states. */
export type CanvasMode = "arrange" | "link" | "states";

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const LINK_STROKE: Record<LinkState, string> = {
  ok: "stroke-green-light",
  blocked: "stroke-danger",
  warning: "stroke-warning",
  hidden: "stroke-line-stronger",
};
const LINK_MARK: Record<LinkState, string> = { ok: "✓", blocked: "✕", warning: "!", hidden: "–" };
const LINK_TONE: Record<LinkState, string> = {
  ok: "border-green-light text-green-light",
  blocked: "border-danger text-danger",
  warning: "border-warning text-warning",
  hidden: "border-line-stronger text-muted",
};
const NODE_TONE: Record<NodeState, string> = {
  normal: "",
  highlight: "ring-2 ring-accent",
  dim: "opacity-50",
  hidden: "opacity-25 border-dashed",
};

/**
 * The scene from above: a flat grid, where a cell is a cell of the document (the isometric
 * picture is the preview's job). Nodes, groups and links are buttons, so everything a pointer
 * does a keyboard does too:
 *
 * - arrange: a node is dragged to a cell, or moved with the arrow keys while it has the focus;
 *   a group moves with the arrows and grows with Shift + arrows; Delete removes what is chosen;
 * - link: the first node pressed is where the link starts, the second where it ends;
 * - states: a press changes the state of a node or link at the chosen step, or a group's wall.
 */
export function VisualCanvas({
  data,
  language,
  mode,
  step,
  selection,
  linkFrom,
  marked,
  onSelect,
  onPlace,
  onMoveGroup,
  onResizeGroup,
  onRemove,
  onPick,
  onNodeState,
  onLinkState,
  onWall,
}: {
  data: VisualData;
  language: Language;
  mode: CanvasMode;
  /** The step whose states are shown in the `states` mode. */
  step: DataStep | undefined;
  selection: Selection;
  /** The node a link is being drawn from. */
  linkFrom: string | null;
  /** Ids of what has a problem. */
  marked: ReadonlySet<string>;
  onSelect: (selection: Selection) => void;
  onPlace: (id: string, x: number, y: number) => void;
  onMoveGroup: (id: string, dx: number, dy: number) => void;
  onResizeGroup: (id: string, dw: number, dh: number) => void;
  onRemove: (selection: NonNullable<Selection>) => void;
  onPick: (id: string) => void;
  onNodeState: (id: string) => void;
  onLinkState: (id: string) => void;
  onWall: (id: string) => void;
}) {
  const t = useTranslations("visuals.canvas");
  const tk = useTranslations("visuals.kinds");
  const ts = useTranslations("visuals.states");
  const board = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; moved: boolean } | null>(
    null,
  );
  const { cols, rows } = data.scene.grid;
  const groups = data.scene.groups ?? [];
  const links = data.scene.links ?? [];
  const states = step ? stepStates(data, step) : null;
  const walls = new Set(step?.walls ?? []);
  const label = (text: { uz: string; ru?: string | null; en?: string | null }) =>
    text[language] || text.uz;
  const nodeName = (id: string) => {
    const node = data.scene.nodes.find((item) => item.id === id);
    return node ? label(node.label) || node.id : id;
  };

  const cellOf = (event: PointerEvent) => {
    const box = board.current?.getBoundingClientRect();
    if (!box) return null;
    return {
      x: Math.min(Math.max(Math.floor((event.clientX - box.left) / CELL), 0), cols - 1),
      y: Math.min(Math.max(Math.floor((event.clientY - box.top) / CELL), 0), rows - 1),
    };
  };

  const pressNode = (id: string) => {
    if (mode === "link") onPick(id);
    else if (mode === "states") onNodeState(id);
    else onSelect({ type: "node", id });
  };

  const nodeKeys = (event: KeyboardEvent, id: string, x: number, y: number) => {
    if (mode !== "arrange") return;
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      onSelect({ type: "node", id });
      onPlace(id, x + arrow[0], y + arrow[1]);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove({ type: "node", id });
    }
  };

  const groupKeys = (event: KeyboardEvent, id: string) => {
    if (mode !== "arrange") return;
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      onSelect({ type: "group", id });
      if (event.shiftKey) onResizeGroup(id, arrow[0], arrow[1]);
      else onMoveGroup(id, arrow[0], arrow[1]);
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove({ type: "group", id });
    }
  };

  const center = (x: number, y: number) => ({ x: (x + 0.5) * CELL, y: (y + 0.5) * CELL });
  const position = (id: string) => {
    const node = data.scene.nodes.find((item) => item.id === id);
    if (!node) return null;
    return drag?.id === id ? center(drag.x, drag.y) : center(node.x, node.y);
  };

  return (
    <div
      data-canvas
      data-mode={mode}
      // The canvas scrolls inside its own box; the page never gets wider than the screen.
      className="border-line-strong bg-base max-w-full overflow-auto rounded-lg border"
      role="group"
      aria-label={t("label", { cols, rows })}
    >
      <div
        ref={board}
        className="relative"
        style={{
          width: cols * CELL,
          height: rows * CELL,
          backgroundImage:
            "linear-gradient(to right, rgb(148 163 184 / 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgb(148 163 184 / 0.12) 1px, transparent 1px)",
          backgroundSize: `${CELL}px ${CELL}px`,
        }}
      >
        {groups.map((group) => {
          const chosen = selection?.type === "group" && selection.id === group.id;
          const wall = mode === "states" && walls.has(group.id);
          return (
            <button
              key={group.id}
              type="button"
              data-group={group.id}
              data-wall={mode === "states" ? wall : undefined}
              aria-pressed={mode === "states" ? wall : chosen}
              aria-label={
                mode === "states"
                  ? t("groupWall", { name: label(group.label) || group.id })
                  : t("group", {
                      kind: tk(`group.${group.kind}`),
                      name: label(group.label) || group.id,
                      x: group.x + 1,
                      y: group.y + 1,
                      w: group.w,
                      h: group.h,
                    })
              }
              onClick={() =>
                mode === "states" ? onWall(group.id) : onSelect({ type: "group", id: group.id })
              }
              onKeyDown={(event) => groupKeys(event, group.id)}
              className={cn(
                "text-12 absolute flex items-start justify-start rounded-md border border-dashed p-1 text-left font-mono",
                wall
                  ? "border-danger bg-danger/10 text-danger border-2 border-solid"
                  : "border-line-stronger bg-surface/40 text-muted",
                chosen ? "border-accent text-accent border-2" : "",
                marked.has(group.id) ? "outline-danger outline-2" : "",
              )}
              style={{
                left: group.x * CELL + 2,
                top: group.y * CELL + 2,
                width: group.w * CELL - 4,
                height: group.h * CELL - 4,
              }}
            >
              <span lang={language} className="truncate">
                {label(group.label) || group.id}
              </span>
            </button>
          );
        })}

        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          width={cols * CELL}
          height={rows * CELL}
        >
          {links.map((link) => {
            const from = position(link.from);
            const to = position(link.to);
            if (!from || !to) return null;
            const state: LinkState =
              mode === "states" ? (states?.links[link.id] ?? "hidden") : "ok";
            return (
              <line
                key={link.id}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                strokeWidth={2}
                strokeDasharray={
                  state === "blocked" ? "8 6" : state === "warning" ? "2 6" : undefined
                }
                className={mode === "states" ? LINK_STROKE[state] : "stroke-accent"}
              />
            );
          })}
        </svg>

        {links.map((link) => {
          const from = position(link.from);
          const to = position(link.to);
          if (!from || !to) return null;
          const state: LinkState = states?.links[link.id] ?? "hidden";
          const chosen = selection?.type === "link" && selection.id === link.id;
          // Two thirds of the way: the arrow's end is told apart, and links in both directions
          // between two nodes do not share a spot.
          const at = { x: from.x + (to.x - from.x) * 0.62, y: from.y + (to.y - from.y) * 0.62 };
          const names = { from: nodeName(link.from), to: nodeName(link.to) };
          return (
            <button
              key={link.id}
              type="button"
              data-link={link.id}
              data-state={mode === "states" ? state : undefined}
              aria-pressed={mode === "states" ? undefined : chosen}
              aria-label={
                mode === "states"
                  ? t("linkState", { ...names, state: ts(`link.${state}`) })
                  : t("link", names)
              }
              onClick={() =>
                mode === "states" ? onLinkState(link.id) : onSelect({ type: "link", id: link.id })
              }
              onKeyDown={(event) => {
                if (mode !== "arrange") return;
                if (event.key === "Delete" || event.key === "Backspace") {
                  event.preventDefault();
                  onRemove({ type: "link", id: link.id });
                }
              }}
              className={cn(
                "bg-card text-12 absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border font-bold",
                mode === "states" ? LINK_TONE[state] : "border-accent text-accent",
                chosen ? "ring-accent ring-2" : "",
                marked.has(link.id) ? "outline-danger outline-2" : "",
              )}
              style={{ left: at.x, top: at.y }}
            >
              <span aria-hidden="true">{mode === "states" ? LINK_MARK[state] : "→"}</span>
            </button>
          );
        })}

        {data.scene.nodes.map((node) => {
          const chosen = selection?.type === "node" && selection.id === node.id;
          const state: NodeState = states?.nodes[node.id] ?? "normal";
          const at = drag?.id === node.id ? drag : node;
          const name = label(node.label) || node.id;
          return (
            <button
              key={node.id}
              type="button"
              data-node={node.id}
              data-x={at.x}
              data-y={at.y}
              data-state={mode === "states" ? state : undefined}
              aria-pressed={
                mode === "arrange" ? chosen : mode === "link" ? linkFrom === node.id : undefined
              }
              aria-label={
                mode === "states"
                  ? t("nodeState", { name, state: ts(`node.${state}`) })
                  : t("node", { kind: tk(`node.${node.kind}`), name, x: node.x + 1, y: node.y + 1 })
              }
              onClick={() => {
                // The click that ends a drag has done its work already.
                if (drag?.moved) return;
                pressNode(node.id);
              }}
              onKeyDown={(event) => nodeKeys(event, node.id, node.x, node.y)}
              onPointerDown={(event) => {
                if (mode !== "arrange" || event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                setDrag({ id: node.id, x: node.x, y: node.y, moved: false });
              }}
              onPointerMove={(event) => {
                if (!drag || drag.id !== node.id) return;
                const cell = cellOf(event);
                if (!cell || (cell.x === drag.x && cell.y === drag.y)) return;
                setDrag({ id: node.id, ...cell, moved: true });
              }}
              onPointerUp={() => {
                if (!drag || drag.id !== node.id) return;
                if (drag.moved) {
                  onSelect({ type: "node", id: node.id });
                  onPlace(node.id, drag.x, drag.y);
                }
                // After the click that follows this pointer-up.
                setTimeout(() => setDrag(null), 0);
              }}
              onPointerCancel={() => setDrag(null)}
              className={cn(
                "border-line-strong bg-card text-fg absolute flex touch-none flex-col items-center justify-center gap-0.5 rounded-md border p-1",
                mode === "arrange" ? "cursor-grab" : "cursor-pointer",
                mode === "states" ? NODE_TONE[state] : "",
                chosen || linkFrom === node.id ? "border-accent ring-accent ring-2" : "",
                marked.has(node.id) ? "outline-danger outline-2" : "",
              )}
              style={{
                left: at.x * CELL + 5,
                top: at.y * CELL + 5,
                width: CELL - 10,
                height: CELL - 10,
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="text-accent size-5 shrink-0">
                <KindIcon kind={node.kind} at={{ x: 12, y: 12 }} size={24} />
              </svg>
              <span lang={language} className="text-11 w-full truncate text-center leading-tight">
                {name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
