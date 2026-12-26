import type { EditorMessages } from "@kubesec/content-editor";
import type { Language } from "@kubesec/visual-lesson/document";

/**
 * Every text the editor of visual lessons shows. The package has no texts of its own: each app
 * passes its translations in this shape (the admin app: the `visuals` part of its messages, with
 * three texts from other parts). `{name}` in a text is filled in with `fill`.
 */
export type VisualEditorMessages = {
  create: {
    title: string;
    slug: string;
    slugHint: string;
    action: string;
  };
  /** Only where files are imported (`VisualCreate` with `importFile`). */
  import?: {
    title: string;
    file: string;
    fileHint: string;
    source: string;
    action: string;
  };
  errors: {
    "slug-taken": string;
    "no-draft": string;
    submitted: string;
    "not-submitted": string;
    "stale-draft": string;
  };
  editor: {
    /** `{title}` */
    heading: string;
    back: string;
    missing: string;
    state: {
      draft: string;
      submitted: string;
      published: string;
      superseded: string;
      missing: string;
    };
    status: {
      /** `{number}` */
      publishedWorking: string;
      /** `{number}` */
      published: string;
      working: string;
      nothing: string;
    };
    unsaved: string;
    reviewNote: string;
    languages: string;
    /** `{count}` */
    missingCount: string;
    complete: string;
    undo: string;
    redo: string;
    validate: string;
    saveDraft: string;
    return: string;
    publish: string;
    submit: string;
    discard: string;
    exportYaml: string;
    exportJson: string;
    keys: string;
    saved: string;
    valid: string;
    submitted: string;
    published: string;
    returned: string;
    discarded: string;
    /** `{number}` */
    restored: string;
    stale: {
      text: string;
      theirs: string;
      mine: string;
      loaded: string;
    };
    problems: {
      /** `{count}` */
      title: string;
      invalid: string;
    };
    export: {
      /** `{format}` */
      title: string;
      dirty: string;
      source: string;
      download: string;
      close: string;
    };
    /** `{language}` */
    preview: string;
    previewHint: string;
    publishConfirm: {
      title: string;
      text: string;
      action: string;
    };
    discardConfirm: {
      title: string;
      text: string;
      action: string;
    };
    returnConfirm: {
      title: string;
      text: string;
      action: string;
    };
  };
  history: {
    title: string;
    table: string;
    empty: string;
    number: string;
    state: string;
    date: string;
    actions: string;
    /** `{number}` */
    revision: string;
    view: string;
    /** `{number}` */
    viewName: string;
    restore: string;
    /** `{number}` */
    restoreName: string;
    /** `{number}`, `{date}` */
    viewing: string;
    close: string;
    restoreConfirm: {
      /** `{number}` */
      title: string;
      text: string;
      action: string;
    };
  };
  meta: {
    title: string;
    lessonTitle: string;
    summary: string;
    duration: string;
    level: string;
    levels: {
      "1": string;
      "2": string;
      "3": string;
    };
    lastChecked: string;
    lab: string;
    labHint: string;
    goals: string;
    /** `{n}` */
    goal: string;
    /** `{n}` */
    removeGoal: string;
    remove: string;
    addGoal: string;
    sources: string;
    sourcesHint: string;
    /** `{n}` */
    sourceTitle: string;
    /** `{n}` */
    sourceUrl: string;
    /** `{n}` */
    removeSource: string;
    addSource: string;
    versions: string;
    /** `{n}` */
    tool: string;
    /** `{n}` */
    version: string;
    /** `{n}` */
    removeVersion: string;
    addVersion: string;
  };
  scene: {
    title: string;
    cols: string;
    rows: string;
    nodeKind: string;
    addNode: string;
    groupKind: string;
    addGroup: string;
    mode: string;
    modes: {
      arrange: string;
      link: string;
      states: string;
    };
    hints: {
      arrange: string;
      linkFrom: string;
      /** `{name}` */
      linkTo: string;
      /** `{step}` */
      states: string;
    };
    said: {
      /** `{name}` */
      blocked: string;
      /** `{name}`, `{x}`, `{y}` */
      moved: string;
      /** `{name}` */
      removed: string;
      noLink: string;
      /** `{from}`, `{to}` */
      linked: string;
      /** `{name}` */
      linkFrom: string;
      linkCancelled: string;
      full: string;
      /** `{name}` */
      added: string;
      /** `{name}`, `{state}` */
      state: string;
    };
    inspector: {
      /** `{id}` */
      node: string;
      /** `{id}` */
      group: string;
      /** `{from}`, `{to}` */
      link: string;
    };
    label: string;
    kind: string;
    column: string;
    row: string;
    width: string;
    height: string;
    removeNode: string;
    removeGroup: string;
    removeLink: string;
    from: string;
    to: string;
    linkLabel: string;
    /** `{count}` */
    links: string;
    /** `{from}`, `{to}` */
    linkName: string;
    /** `{from}`, `{to}` */
    removeLinkName: string;
    remove: string;
    choose: string;
    addLink: string;
  };
  canvas: {
    /** `{cols}`, `{rows}` */
    label: string;
    /** `{kind}`, `{name}`, `{x}`, `{y}`, `{w}`, `{h}` */
    group: string;
    /** `{name}` */
    groupWall: string;
    /** `{from}`, `{to}` */
    link: string;
    /** `{from}`, `{to}`, `{state}` */
    linkState: string;
    /** `{kind}`, `{name}`, `{x}`, `{y}` */
    node: string;
    /** `{name}`, `{state}` */
    nodeState: string;
  };
  kinds: {
    node: {
      pod: string;
      service: string;
      namespace: string;
      node: string;
      internet: string;
      user: string;
      file: string;
      process: string;
      database: string;
      dns: string;
      ingress: string;
      policy: string;
      secret: string;
      configmap: string;
      serviceaccount: string;
      role: string;
      volume: string;
    };
    group: {
      namespace: string;
      node: string;
      cluster: string;
      zone: string;
    };
  };
  states: {
    link: {
      ok: string;
      blocked: string;
      warning: string;
      hidden: string;
    };
    node: {
      normal: string;
      highlight: string;
      dim: string;
      hidden: string;
    };
  };
  steps: {
    title: string;
    timeline: string;
    untitled: string;
    broken: string;
    untranslated: string;
    add: string;
    duplicate: string;
    earlier: string;
    later: string;
    remove: string;
    said: {
      /** `{n}` */
      added: string;
      /** `{n}` */
      duplicated: string;
      /** `{n}`, `{total}` */
      moved: string;
      /** `{n}` */
      removed: string;
    };
    /** `{n}`, `{total}` */
    heading: string;
    short: string;
    shortHint: string;
    stepTitle: string;
    text: string;
    description: string;
    descriptionHint: string;
    points: string;
    /** `{n}` */
    point: string;
    /** `{n}` */
    removePoint: string;
    removeItem: string;
    addPoint: string;
    codeLanguage: string;
    code: string;
    codeHint: string;
    noScene: string;
    linkStates: string;
    noLinks: string;
    /** `{from}`, `{to}` */
    linkName: string;
    nodeStates: string;
    noNodes: string;
    walls: string;
    noGroups: string;
  };
  player: {
    /** `{title}` */
    player: string;
    /** `{step}`, `{total}` */
    stepOf: string;
    steps: string;
    previous: string;
    next: string;
    goals: string;
    /** `{done}`, `{total}` */
    goalsDone: string;
    goalDone: string;
    goalOpen: string;
    code: string;
    copy: string;
    copied: string;
    labEyebrow: string;
    /** `{title}` */
    lab: string;
    completed: string;
    completeFailed: string;
    retry: string;
    /** `{title}` */
    picture: string;
    legend: {
      title: string;
      ok: string;
      blocked: string;
      warning: string;
      wall: string;
    };
    empty: string;
  };
  /** The three languages of a document, as "Preview: {language}" names them. */
  languages: Record<Language, string>;
  /** Said while an action runs ("Saving…"). */
  saving: string;
  /** The words of the rich text field (`packages/content-editor`). */
  richText: EditorMessages["richText"];
};

/** A text with its `{arguments}` filled in. */
export const fill = (message: string, values: Record<string, string | number>) =>
  message.replace(/\{(\w+)\}/g, (whole, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : whole,
  );

/** The dotted paths of the texts under one part: `state.draft`, `stale.text`. */
export type TextKey<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${TextKey<T[K]>}`;
}[keyof T & string];

type Values = Record<string, string | number>;

/** Reads the texts of one part by key: `reader(texts.steps)("heading", { n: 1, total: 3 })`. */
export const reader =
  <T>(texts: T) =>
  (key: TextKey<T>, values?: Values): string => {
    let found: unknown = texts;
    for (const name of key.split(".")) {
      found = typeof found === "object" && found !== null ? Reflect.get(found, name) : undefined;
    }
    // A text the app did not pass is shown as its key, as message libraries do.
    if (typeof found !== "string") return key;
    return values ? fill(found, values) : found;
  };
