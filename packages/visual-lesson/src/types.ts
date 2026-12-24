/*
 * The shapes of a visual lesson. They mirror the API (`PublicVisualLesson`, `VisualData` in
 * api/openapi.json) and are written out here, so that this package needs no API client: an
 * answer of the API is passed in as it is.
 */

export const LANGUAGES = ["uz", "ru", "en"] as const;
export type Language = (typeof LANGUAGES)[number];

export const NODE_KINDS = [
  "pod",
  "service",
  "namespace",
  "node",
  "internet",
  "user",
  "file",
  "process",
  "database",
  "dns",
  "ingress",
  "policy",
  "secret",
  "configmap",
  "serviceaccount",
  "role",
  "volume",
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export const GROUP_KINDS = ["namespace", "node", "cluster", "zone"] as const;
export type GroupKind = (typeof GROUP_KINDS)[number];

export const LINK_STATES = ["ok", "blocked", "warning", "hidden"] as const;
export type LinkState = (typeof LINK_STATES)[number];

export const NODE_STATES = ["normal", "highlight", "dim", "hidden"] as const;
export type NodeState = (typeof NODE_STATES)[number];

export const CODE_LANGUAGES = [
  "bash",
  "sh",
  "yaml",
  "json",
  "hcl",
  "dockerfile",
  "go",
  "python",
  "rust",
  "sql",
  "ini",
  "toml",
  "diff",
  "text",
] as const;
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];

export type Grid = { cols: number; rows: number };

/** Text inside a paragraph or a list item. */
export type RichSpan = {
  text: string;
  bold?: boolean | null;
  italic?: boolean | null;
  code?: boolean | null;
  href?: string | null;
};
export type RichInline = string | RichSpan;
export type RichNode =
  { kind: "p"; content: RichInline[] } | { kind: "ul" | "ol"; items: RichInline[][] };

export type StepCode = { language: CodeLanguage; text: string };

// ---- What readers get: one language, every step fully expanded --------------------------------

export type SceneGroup = {
  id: string;
  kind: GroupKind;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
};
export type SceneNode = {
  id: string;
  kind: NodeKind;
  label: string;
  x: number;
  y: number;
  group?: string | null;
};
export type SceneLink = { id: string; from: string; to: string; label?: string | null };
export type Scene = { grid: Grid; groups: SceneGroup[]; nodes: SceneNode[]; links: SceneLink[] };

export type Step = {
  id: string;
  short?: string | null;
  title: string;
  text: RichNode[];
  /** What the picture shows at this step, for people who do not see it. */
  description: string;
  points: string[];
  code?: StepCode | null;
  /** The state of every link of the scene. */
  links: Record<string, LinkState>;
  /** The state of every node of the scene. */
  nodes: Record<string, NodeState>;
  /** Ids of the groups with a policy wall. */
  walls: string[];
};

/** `PublicVisualLesson` of the API. */
export type VisualLesson = {
  slug: string;
  locale: Language;
  localeFallback: boolean;
  title: string;
  summary: string;
  duration: number;
  level: number;
  goals: string[];
  sources: { title: string; url: string }[];
  toolVersions: { tool: string; version: string }[];
  lastChecked?: string | null;
  labTemplate?: { id: string; title: string } | null;
  scene: Scene;
  steps: Step[];
  publishedAt?: string;
};

// ---- What authors edit: one document for all languages (`VisualData`) ---------------------------

export type Localized = { uz: string; ru?: string | null; en?: string | null };
export type LocalizedRich = { uz: RichNode[]; ru?: RichNode[] | null; en?: RichNode[] | null };

export type DataGroup = Omit<SceneGroup, "label"> & { label: Localized };
export type DataNode = Omit<SceneNode, "label"> & { label: Localized };
export type DataLink = { id: string; from: string; to: string; label?: Localized | null };
export type DataScene = {
  grid: Grid;
  groups?: DataGroup[];
  nodes: DataNode[];
  links?: DataLink[];
};
export type DataStep = {
  id: string;
  short?: Localized | null;
  title: Localized;
  text: LocalizedRich;
  description: Localized;
  points?: Localized[];
  code?: StepCode | null;
  /** Only what differs: a link that is not named is hidden. */
  links?: Record<string, LinkState>;
  /** Only what differs: a node that is not named is normal. */
  nodes?: Record<string, NodeState>;
  walls?: string[];
};
export type VisualData = {
  title: Localized;
  summary: Localized;
  duration: number;
  level: number;
  goals?: Localized[];
  sources?: { title: string; url: string }[];
  lastChecked?: string | null;
  toolVersions?: { tool: string; version: string }[];
  labTemplate?: string | null;
  scene: DataScene;
  steps: DataStep[];
};
