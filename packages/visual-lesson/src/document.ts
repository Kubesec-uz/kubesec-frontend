/*
 * The document of a visual lesson (all languages) and what readers get from it (one language).
 * No React here: the editor's preview, the tests and the fixture API of the browser suite use it.
 */
import type {
  DataStep,
  Language,
  LinkState,
  Localized,
  LocalizedRich,
  NodeState,
  RichNode,
  Step,
  VisualData,
  VisualLesson,
} from "./types.ts";

export type * from "./types.ts";
export {
  CODE_LANGUAGES,
  GROUP_KINDS,
  LANGUAGES,
  LINK_STATES,
  NODE_KINDS,
  NODE_STATES,
} from "./types.ts";

const has = (text: Localized | LocalizedRich | null | undefined, language: Language) => {
  const value = text?.[language];
  return value !== undefined && value !== null && value.length > 0;
};

/**
 * JSON pointers into the document (`/steps/2/title`) of the texts that lack a language, in the
 * order of the document. A language is present only when this list is empty (backend D-250).
 */
export function missingTexts(data: VisualData, language: Language): string[] {
  const missing: string[] = [];
  const check = (text: Localized | LocalizedRich | null | undefined, pointer: string) => {
    if (text && !has(text, language)) missing.push(pointer);
  };
  check(data.title, "/title");
  check(data.summary, "/summary");
  data.goals?.forEach((goal, i) => check(goal, `/goals/${i}`));
  data.scene.groups?.forEach((group, i) => check(group.label, `/scene/groups/${i}/label`));
  data.scene.nodes.forEach((node, i) => check(node.label, `/scene/nodes/${i}/label`));
  data.scene.links?.forEach((link, i) => check(link.label, `/scene/links/${i}/label`));
  data.steps.forEach((step, i) => {
    const at = `/steps/${i}`;
    check(step.short, `${at}/short`);
    check(step.title, `${at}/title`);
    check(step.text, `${at}/text`);
    check(step.description, `${at}/description`);
    step.points?.forEach((point, j) => check(point, `${at}/points/${j}`));
  });
  return missing;
}

/** The language readers get when they ask for `asked`: it, when the whole lesson has it. */
export function languageFor(data: VisualData, asked: Language): Language {
  return asked === "uz" || missingTexts(data, asked).length === 0 ? asked : "uz";
}

/** Every link and node of the scene with its state at a step (backend D-251). */
export function stepStates(
  data: VisualData,
  step: Pick<DataStep, "links" | "nodes">,
): { links: Record<string, LinkState>; nodes: Record<string, NodeState> } {
  const links: Record<string, LinkState> = {};
  for (const link of data.scene.links ?? []) links[link.id] = step.links?.[link.id] ?? "hidden";
  const nodes: Record<string, NodeState> = {};
  for (const node of data.scene.nodes) nodes[node.id] = step.nodes?.[node.id] ?? "normal";
  return { links, nodes };
}

/**
 * The document in one language, as `GET /visual-lessons/{slug}` answers it. A text the language
 * lacks is taken from Uzbek only with `lenient` (the editor's preview of an unfinished
 * translation); readers never get a mix: ask `languageFor` first.
 */
export function resolveLesson(
  slug: string,
  data: VisualData,
  language: Language,
  options: { asked?: Language; lenient?: boolean; labTitle?: string | null } = {},
): VisualLesson {
  const locale = options.lenient ? language : languageFor(data, language);
  const text = (value: Localized) => value[locale] || value.uz || "";
  const rich = (value: LocalizedRich): RichNode[] => {
    const own = value[locale];
    return own && own.length > 0 ? own : (value.uz ?? []);
  };
  const steps = data.steps.map((step): Step => ({
    id: step.id,
    short: step.short ? text(step.short) : null,
    title: text(step.title),
    text: rich(step.text),
    description: text(step.description),
    points: (step.points ?? []).map(text),
    code: step.code ?? null,
    ...stepStates(data, step),
    walls: step.walls ?? [],
  }));
  return {
    slug,
    locale,
    localeFallback: locale !== (options.asked ?? language),
    title: text(data.title),
    summary: text(data.summary),
    duration: data.duration,
    level: data.level,
    goals: (data.goals ?? []).map(text),
    sources: data.sources ?? [],
    toolVersions: data.toolVersions ?? [],
    lastChecked: data.lastChecked ?? null,
    labTemplate:
      data.labTemplate && options.labTitle
        ? { id: data.labTemplate, title: options.labTitle }
        : null,
    scene: {
      grid: data.scene.grid,
      groups: (data.scene.groups ?? []).map((group) => ({ ...group, label: text(group.label) })),
      nodes: data.scene.nodes.map((node) => ({ ...node, label: text(node.label) })),
      links: (data.scene.links ?? []).map((link) => ({
        id: link.id,
        from: link.from,
        to: link.to,
        label: link.label ? text(link.label) : null,
      })),
    },
    steps,
  };
}

export type RuleProblem = { field: string; code: string };

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * The rules of a document that its JSON Schema cannot state (backend D-252): unique ids, links
 * and steps name what exists, everything lies inside the grid, one node per cell, a step's
 * `description` exists in every language the step has, `lastChecked` is a real day. `field` is a
 * JSON pointer into the document. The server is the judge; this copy serves the tests of the
 * lesson files and the fixture API of the browser suite.
 */
export function checkRules(data: VisualData): RuleProblem[] {
  const problems: RuleProblem[] = [];
  const refuse = (field: string, code: string) => problems.push({ field, code });
  const { cols, rows } = data.scene.grid;
  const ids = new Set<string>();
  const unique = (id: string, field: string) => {
    if (ids.has(id)) refuse(field, "duplicate");
    ids.add(id);
  };
  const groups = new Set<string>();
  (data.scene.groups ?? []).forEach((group, i) => {
    const at = `/scene/groups/${i}`;
    unique(group.id, `${at}/id`);
    groups.add(group.id);
    if (group.x + group.w > cols) refuse(`${at}/w`, "range");
    if (group.y + group.h > rows) refuse(`${at}/h`, "range");
  });
  const nodes = new Set<string>();
  const cells = new Set<string>();
  data.scene.nodes.forEach((node, i) => {
    const at = `/scene/nodes/${i}`;
    unique(node.id, `${at}/id`);
    nodes.add(node.id);
    if (node.x >= cols) refuse(`${at}/x`, "range");
    if (node.y >= rows) refuse(`${at}/y`, "range");
    const cell = `${node.x},${node.y}`;
    if (cells.has(cell)) refuse(`${at}/x`, "overlap");
    cells.add(cell);
    if (node.group && !groups.has(node.group)) refuse(`${at}/group`, "reference");
  });
  const links = new Set<string>();
  (data.scene.links ?? []).forEach((link, i) => {
    const at = `/scene/links/${i}`;
    unique(link.id, `${at}/id`);
    links.add(link.id);
    if (!nodes.has(link.from)) refuse(`${at}/from`, "reference");
    if (!nodes.has(link.to)) refuse(`${at}/to`, "reference");
    if (link.from === link.to) refuse(`${at}/to`, "loop");
  });
  const steps = new Set<string>();
  data.steps.forEach((step, i) => {
    const at = `/steps/${i}`;
    if (steps.has(step.id)) refuse(`${at}/id`, "duplicate");
    steps.add(step.id);
    for (const id of Object.keys(step.links ?? {})) {
      if (!links.has(id)) refuse(`${at}/links/${id}`, "reference");
    }
    for (const id of Object.keys(step.nodes ?? {})) {
      if (!nodes.has(id)) refuse(`${at}/nodes/${id}`, "reference");
    }
    (step.walls ?? []).forEach((id, j) => {
      if (!groups.has(id)) refuse(`${at}/walls/${j}`, "reference");
    });
    for (const language of ["ru", "en"] as const) {
      if (has(step.title, language) && !has(step.description, language)) {
        refuse(`${at}/description/${language}`, "required");
      }
    }
  });
  if (data.lastChecked) {
    const match = DATE.exec(data.lastChecked);
    const day = match ? new Date(`${data.lastChecked}T00:00:00Z`) : null;
    const real =
      day !== null &&
      !Number.isNaN(day.getTime()) &&
      day.toISOString().slice(0, 10) === data.lastChecked;
    if (!real) refuse("/lastChecked", "date");
  }
  return problems;
}
