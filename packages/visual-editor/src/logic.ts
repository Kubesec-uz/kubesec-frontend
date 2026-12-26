import type { Schemas } from "@kubesec/api-client";
import {
  LINK_STATES,
  NODE_STATES,
  type DataGroup,
  type DataLink,
  type DataNode,
  type DataStep,
  type GroupKind,
  type Language,
  type LinkState,
  type Localized,
  type LocalizedRich,
  type NodeKind,
  type NodeState,
  type VisualData,
} from "@kubesec/visual-lesson/document";

/*
 * What the editor of a visual lesson does to its document (step 21, D-19.77). Everything here is
 * a function from a document to a new document, so the history of the editor is a list of
 * documents and "undo" is a step back in it. Nothing here knows React.
 */

// ---- A new document ----------------------------------------------------------------------------

const blank = (): Localized => ({ uz: "" });

export const emptyStep = (id: string): DataStep => ({
  id,
  title: blank(),
  text: { uz: [] },
  description: blank(),
});

/** What the editor starts with when nothing is written yet. */
export const emptyDocument = (): VisualData => ({
  title: blank(),
  summary: blank(),
  duration: 5,
  level: 1,
  goals: [],
  sources: [],
  toolVersions: [],
  scene: { grid: { cols: 8, rows: 6 }, groups: [], nodes: [], links: [] },
  steps: [emptyStep("step-1"), emptyStep("step-2")],
});

/** The limits of the format (api/visual-lesson.schema.json), for the fields and the buttons. */
export const LIMITS = {
  grid: { min: 4, max: 24 },
  nodes: 40,
  groups: 12,
  links: 80,
  steps: { min: 2, max: 20 },
  goals: 8,
  points: 8,
  title: 120,
  summary: 600,
  label: 40,
  short: 40,
  description: 600,
  code: 4000,
  note: 1000,
} as const;

// ---- History -----------------------------------------------------------------------------------

/** How many states "undo" can go back. */
export const HISTORY_LIMIT = 100;
/** Changes of one field that follow each other faster than this are one step of the history. */
const SAME_EDIT_MS = 1000;

export type History = {
  past: VisualData[];
  present: VisualData;
  future: VisualData[];
  /** What the last change was and when, to join the letters typed into one field. */
  tag: string | null;
  at: number;
};

export const startHistory = (present: VisualData): History => ({
  past: [],
  present,
  future: [],
  tag: null,
  at: 0,
});

/**
 * The history after a change. With a `tag`, a change that follows another of the same tag within
 * a second replaces it: a typed word is one step, not one per letter.
 */
export function record(
  history: History,
  next: VisualData,
  tag: string | null,
  at: number,
): History {
  if (next === history.present) return history;
  const joins = tag !== null && tag === history.tag && at - history.at < SAME_EDIT_MS;
  return {
    past: joins ? history.past : [...history.past, history.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
    tag,
    at,
  };
}

export function undo(history: History): History {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
    tag: null,
    at: 0,
  };
}

export function redo(history: History): History {
  const [next, ...future] = history.future;
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future, tag: null, at: 0 };
}

// ---- The scene ---------------------------------------------------------------------------------

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const groupsOf = (data: VisualData) => data.scene.groups ?? [];
const linksOf = (data: VisualData) => data.scene.links ?? [];

/** Ids are unique among groups, nodes and links together. */
function sceneIds(data: VisualData): Set<string> {
  return new Set([
    ...groupsOf(data).map((group) => group.id),
    ...data.scene.nodes.map((node) => node.id),
    ...linksOf(data).map((link) => link.id),
  ]);
}

/** `pod-1`, `pod-2`, …: the first that nothing has. */
export function freeId(taken: ReadonlySet<string>, base: string): string {
  for (let n = 1; ; n += 1) {
    const id = `${base}-${n}`;
    if (!taken.has(id)) return id;
  }
}

const withScene = (data: VisualData, scene: Partial<VisualData["scene"]>): VisualData => ({
  ...data,
  scene: { ...data.scene, ...scene },
});

const nodeAt = (data: VisualData, x: number, y: number) =>
  data.scene.nodes.find((node) => node.x === x && node.y === y);

/** The group a cell lies in: the smallest, when groups are nested. */
export function groupAt(data: VisualData, x: number, y: number): DataGroup | undefined {
  return groupsOf(data)
    .filter((g) => x >= g.x && x < g.x + g.w && y >= g.y && y < g.y + g.h)
    .sort((a, b) => a.w * a.h - b.w * b.h)[0];
}

/** The first cell without a node, row by row; `null` when the grid is full. */
export function freeCell(data: VisualData): { x: number; y: number } | null {
  const { cols, rows } = data.scene.grid;
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (!nodeAt(data, x, y)) return { x, y };
    }
  }
  return null;
}

export type Added = { data: VisualData; id: string };

/** A node of a kind on the first free cell, named by its id until the author writes a label. */
export function addNode(data: VisualData, kind: NodeKind): Added | null {
  const cell = freeCell(data);
  if (!cell || data.scene.nodes.length >= LIMITS.nodes) return null;
  const id = freeId(sceneIds(data), kind);
  const node: DataNode = {
    id,
    kind,
    label: { uz: id },
    ...cell,
    group: groupAt(data, cell.x, cell.y)?.id ?? null,
  };
  return { data: withScene(data, { nodes: [...data.scene.nodes, node] }), id };
}

/**
 * A node on another cell. The same document comes back when the cell is outside the grid or
 * another node stands there: one cell holds one node. The node belongs to the group it lands in.
 */
export function placeNode(data: VisualData, id: string, x: number, y: number): VisualData {
  const node = data.scene.nodes.find((item) => item.id === id);
  if (!node) return data;
  const { cols, rows } = data.scene.grid;
  const to = { x: clamp(x, 0, cols - 1), y: clamp(y, 0, rows - 1) };
  if (to.x === node.x && to.y === node.y) return data;
  if (nodeAt(data, to.x, to.y)) return data;
  const moved = { ...node, ...to, group: groupAt(data, to.x, to.y)?.id ?? null };
  return withScene(data, {
    nodes: data.scene.nodes.map((item) => (item.id === id ? moved : item)),
  });
}

export const moveNode = (data: VisualData, id: string, dx: number, dy: number): VisualData => {
  const node = data.scene.nodes.find((item) => item.id === id);
  return node ? placeNode(data, id, node.x + dx, node.y + dy) : data;
};

export const changeNode = (data: VisualData, id: string, patch: Partial<DataNode>): VisualData =>
  withScene(data, {
    nodes: data.scene.nodes.map((node) => (node.id === id ? { ...node, ...patch } : node)),
  });

const without = <T>(record: Record<string, T> | undefined, key: string) => {
  if (!record || !(key in record)) return record;
  return Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));
};

/** A node goes with its links and with what the steps say about them. */
export function removeNode(data: VisualData, id: string): VisualData {
  const gone = new Set(
    linksOf(data)
      .filter((link) => link.from === id || link.to === id)
      .map((link) => link.id),
  );
  return {
    ...withScene(data, {
      nodes: data.scene.nodes.filter((node) => node.id !== id),
      links: linksOf(data).filter((link) => !gone.has(link.id)),
    }),
    steps: data.steps.map((step) => ({
      ...step,
      nodes: without(step.nodes, id),
      links: [...gone].reduce((links, link) => without(links, link), step.links),
    })),
  };
}

/** Every node belongs to the group its cell lies in. */
const regrouped = (data: VisualData): VisualData =>
  withScene(data, {
    nodes: data.scene.nodes.map((node) => {
      const group = groupAt(data, node.x, node.y)?.id ?? null;
      return (node.group ?? null) === group ? node : { ...node, group };
    }),
  });

/** A 2 × 2 group in the top left corner, or as large as the grid lets it be. */
export function addGroup(data: VisualData, kind: GroupKind): Added | null {
  if (groupsOf(data).length >= LIMITS.groups) return null;
  const id = freeId(sceneIds(data), kind);
  const group: DataGroup = { id, kind, label: { uz: id }, x: 0, y: 0, w: 2, h: 2 };
  return { data: regrouped(withScene(data, { groups: [...groupsOf(data), group] })), id };
}

/** A group moved or resized; it stays inside the grid and at least one cell large. */
export function changeGroup(data: VisualData, id: string, patch: Partial<DataGroup>): VisualData {
  const { cols, rows } = data.scene.grid;
  const groups = groupsOf(data).map((group) => {
    if (group.id !== id) return group;
    const next = { ...group, ...patch };
    const x = clamp(next.x, 0, cols - 1);
    const y = clamp(next.y, 0, rows - 1);
    return { ...next, x, y, w: clamp(next.w, 1, cols - x), h: clamp(next.h, 1, rows - y) };
  });
  return regrouped(withScene(data, { groups }));
}

export function removeGroup(data: VisualData, id: string): VisualData {
  return {
    ...regrouped(withScene(data, { groups: groupsOf(data).filter((group) => group.id !== id) })),
    steps: data.steps.map((step) =>
      step.walls?.includes(id)
        ? { ...step, walls: step.walls.filter((wall) => wall !== id) }
        : step,
    ),
  };
}

/** A link from one node to another; `null` for a loop or a link that already exists. */
export function addLink(data: VisualData, from: string, to: string): Added | null {
  const links = linksOf(data);
  if (from === to || links.length >= LIMITS.links) return null;
  if (links.some((link) => link.from === from && link.to === to)) return null;
  const known = new Set(data.scene.nodes.map((node) => node.id));
  if (!known.has(from) || !known.has(to)) return null;
  const id = freeId(sceneIds(data), `${from}-${to}`.slice(0, 40));
  const link: DataLink = { id, from, to, label: null };
  return { data: withScene(data, { links: [...links, link] }), id };
}

export const changeLink = (data: VisualData, id: string, patch: Partial<DataLink>): VisualData =>
  withScene(data, {
    links: linksOf(data).map((link) => (link.id === id ? { ...link, ...patch } : link)),
  });

export function removeLink(data: VisualData, id: string): VisualData {
  return {
    ...withScene(data, { links: linksOf(data).filter((link) => link.id !== id) }),
    steps: data.steps.map((step) => ({ ...step, links: without(step.links, id) })),
  };
}

/** A smaller grid pushes nothing out: it stops at the farthest node and group. */
export function resizeGrid(data: VisualData, size: { cols?: number; rows?: number }): VisualData {
  const farX = Math.max(
    0,
    ...data.scene.nodes.map((node) => node.x + 1),
    ...groupsOf(data).map((group) => group.x + group.w),
  );
  const farY = Math.max(
    0,
    ...data.scene.nodes.map((node) => node.y + 1),
    ...groupsOf(data).map((group) => group.y + group.h),
  );
  const { min, max } = LIMITS.grid;
  const cols = clamp(size.cols ?? data.scene.grid.cols, Math.max(min, farX), max);
  const rows = clamp(size.rows ?? data.scene.grid.rows, Math.max(min, farY), max);
  if (cols === data.scene.grid.cols && rows === data.scene.grid.rows) return data;
  return withScene(data, { grid: { cols, rows } });
}

// ---- Steps -------------------------------------------------------------------------------------

const stepIds = (data: VisualData) => new Set(data.steps.map((step) => step.id));

export const changeStep = (
  data: VisualData,
  index: number,
  patch: Partial<DataStep>,
): VisualData => ({
  ...data,
  steps: data.steps.map((step, i) => (i === index ? { ...step, ...patch } : step)),
});

/** A new empty step after `index`. It shows what the step before it shows. */
export function addStep(data: VisualData, index: number): VisualData {
  if (data.steps.length >= LIMITS.steps.max) return data;
  const before = data.steps[index];
  const step: DataStep = {
    ...emptyStep(freeId(stepIds(data), "step")),
    links: before?.links ? { ...before.links } : undefined,
    nodes: before?.nodes ? { ...before.nodes } : undefined,
    walls: before?.walls ? [...before.walls] : undefined,
  };
  return {
    ...data,
    steps: [...data.steps.slice(0, index + 1), step, ...data.steps.slice(index + 1)],
  };
}

/** A copy of a step, texts and states, right after it. */
export function duplicateStep(data: VisualData, index: number): VisualData {
  const step = data.steps[index];
  if (!step || data.steps.length >= LIMITS.steps.max) return data;
  const copy: DataStep = { ...structuredClone(step), id: freeId(stepIds(data), "step") };
  return {
    ...data,
    steps: [...data.steps.slice(0, index + 1), copy, ...data.steps.slice(index + 1)],
  };
}

export function moveStep(data: VisualData, index: number, by: -1 | 1): VisualData {
  const to = index + by;
  if (to < 0 || to >= data.steps.length) return data;
  const steps = [...data.steps];
  const [step] = steps.splice(index, 1);
  if (!step) return data;
  steps.splice(to, 0, step);
  return { ...data, steps };
}

/** A lesson keeps at least one step in the editor (the format asks for two to be saved). */
export function removeStep(data: VisualData, index: number): VisualData {
  if (data.steps.length <= 1) return data;
  return { ...data, steps: data.steps.filter((_, i) => i !== index) };
}

/** A link's state at a step. `hidden` is what a link is when the step does not name it. */
export function setLinkState(
  data: VisualData,
  index: number,
  link: string,
  state: LinkState,
): VisualData {
  const step = data.steps[index];
  if (!step) return data;
  const links = state === "hidden" ? without(step.links, link) : { ...step.links, [link]: state };
  return changeStep(data, index, { links: links ?? {} });
}

/** A node's state at a step. `normal` is what a node is when the step does not name it. */
export function setNodeState(
  data: VisualData,
  index: number,
  node: string,
  state: NodeState,
): VisualData {
  const step = data.steps[index];
  if (!step) return data;
  const nodes = state === "normal" ? without(step.nodes, node) : { ...step.nodes, [node]: state };
  return changeStep(data, index, { nodes: nodes ?? {} });
}

export function toggleWall(data: VisualData, index: number, group: string): VisualData {
  const step = data.steps[index];
  if (!step) return data;
  const walls = step.walls ?? [];
  return changeStep(data, index, {
    walls: walls.includes(group) ? walls.filter((id) => id !== group) : [...walls, group],
  });
}

/** The state after a click in the picture: the next one, around. */
export const nextLinkState = (state: LinkState): LinkState =>
  LINK_STATES[(LINK_STATES.indexOf(state) + 1) % LINK_STATES.length] ?? "ok";
export const nextNodeState = (state: NodeState): NodeState =>
  NODE_STATES[(NODE_STATES.indexOf(state) + 1) % NODE_STATES.length] ?? "normal";

// ---- Texts -------------------------------------------------------------------------------------

/** A text with one language changed. An emptied translation is absent, not an empty string. */
export function withText(
  text: Localized | null | undefined,
  language: Language,
  value: string,
): Localized {
  const next: Localized = { ...(text ?? { uz: "" }) };
  if (language === "uz") next.uz = value;
  else if (value === "") delete next[language];
  else next[language] = value;
  return next;
}

export function withRich(
  text: LocalizedRich,
  language: Language,
  value: LocalizedRich["uz"],
): LocalizedRich {
  const next: LocalizedRich = { ...text };
  if (language === "uz") next.uz = value;
  else if (value.length === 0) delete next[language];
  else next[language] = value;
  return next;
}

const isBlank = (text: Localized | null | undefined) =>
  !text || [text.uz, text.ru, text.en].every((value) => !value || value.trim() === "");

const trimmed = (text: Localized): Localized => {
  const next: Localized = { uz: text.uz.trim() };
  for (const language of ["ru", "en"] as const) {
    const value = text[language]?.trim();
    if (value) next[language] = value;
  }
  return next;
};

/** The object without the keys that hold nothing: the API's format has no `null`. */
function present<T extends object>(value: T): T {
  const kept = Object.entries(value).filter(([, held]) => held !== null && held !== undefined);
  return Object.fromEntries(kept) as T;
}

/**
 * The document as it is sent: texts trimmed, and what the author left empty (a step's short name,
 * a link's label, a point, a goal, the code, the lab, the day it was checked) and the group of a
 * node that stands in none absent, as the format wants it: the API refuses a `null` there
 * ("wrong type") as it refuses any other value that is not the field's own.
 */
export function forSaving(data: VisualData): VisualData {
  const lab = data.labTemplate?.trim();
  const day = data.lastChecked?.trim();
  return present({
    ...data,
    title: trimmed(data.title),
    summary: trimmed(data.summary),
    goals: (data.goals ?? []).filter((goal) => !isBlank(goal)).map(trimmed),
    sources: (data.sources ?? [])
      .map((source) => ({ title: source.title.trim(), url: source.url.trim() }))
      .filter((source) => source.title !== "" || source.url !== ""),
    toolVersions: (data.toolVersions ?? [])
      .map((item) => ({ tool: item.tool.trim(), version: item.version.trim() }))
      .filter((item) => item.tool !== "" || item.version !== ""),
    labTemplate: lab ? lab : null,
    lastChecked: day ? day : null,
    scene: {
      grid: data.scene.grid,
      groups: groupsOf(data).map((group) => ({ ...group, label: trimmed(group.label) })),
      nodes: data.scene.nodes.map((node) => present({ ...node, label: trimmed(node.label) })),
      links: linksOf(data).map((link) =>
        present({
          ...link,
          label: isBlank(link.label) || !link.label ? null : trimmed(link.label),
        }),
      ),
    },
    steps: data.steps.map((step) =>
      present({
        ...step,
        short: isBlank(step.short) || !step.short ? null : trimmed(step.short),
        title: trimmed(step.title),
        description: trimmed(step.description),
        points: (step.points ?? []).filter((point) => !isBlank(point)).map(trimmed),
        code: step.code && step.code.text.trim() !== "" ? step.code : null,
      }),
    ),
  });
}

// ---- Problems ----------------------------------------------------------------------------------

/** A problem of the document, as the API names it: a JSON pointer into the document, and why. */
export type Problem = { field: string; code: string; message: string };

/** The API points into the request body (`/data/steps/0/title/uz`); the editor into the document. */
export const inDocument = (pointer: string) =>
  pointer === "/data" ? "" : pointer.startsWith("/data/") ? pointer.slice(5) : pointer;

/** The problems at a value or inside it. */
export const problemsAt = (problems: readonly Problem[], pointer: string): Problem[] =>
  problems.filter(
    (problem) => problem.field === pointer || problem.field.startsWith(`${pointer}/`),
  );

/** The first problem's text at a value or inside it, for the field's error line. */
export const problemText = (problems: readonly Problem[], pointer: string): string | undefined =>
  problemsAt(problems, pointer)[0]?.message;

/** Which part of the editor a pointer lies in, so that a problem's line can open it. */
export type Place =
  | { area: "meta" }
  | { area: "scene"; kind: "node" | "group" | "link" | "grid"; index: number | null }
  | { area: "step"; index: number };

export function placeOf(pointer: string): Place {
  const parts = pointer.split("/").slice(1);
  const index = Number(parts[2]);
  if (parts[0] === "steps" && parts[1] !== undefined) {
    const step = Number(parts[1]);
    return Number.isInteger(step) ? { area: "step", index: step } : { area: "meta" };
  }
  if (parts[0] === "scene") {
    const kind =
      parts[1] === "nodes"
        ? "node"
        : parts[1] === "groups"
          ? "group"
          : parts[1] === "links"
            ? "link"
            : "grid";
    return { area: "scene", kind, index: Number.isInteger(index) ? index : null };
  }
  return { area: "meta" };
}

/** A language is the same in two pointers lists; the count is what the tab shows. */
export const missingIn = (pointers: readonly string[], pointer: string): boolean =>
  pointers.includes(pointer);

/** The tone of a state's badge: the working copy, what is published, a revision in the history. */
export const visualStateTone = {
  draft: "blue",
  submitted: "warning",
  published: "green",
  superseded: "muted",
  missing: "muted",
} as const satisfies Record<Schemas["VisualRevisionState"] | "missing", string>;
