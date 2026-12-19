// Generates generated/theme.css (Tailwind v4 @theme) from src/design-tokens.json + src/extensions.json.
// Run: pnpm --filter @kubesec/tokens generate   (tests fail if the committed file is stale)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Theme variable name for each colour group. Tailwind turns `--color-x` into bg-x / text-x / border-x. */
const COLOR_NAME = {
  bg: (k) => kebab(k), // bg-base, bg-surface, bg-card, bg-code, bg-accent-soft …
  border: (k) => (k === "default" ? "line" : `line-${kebab(k)}`), // border-line, border-line-strong …
  text: (k) => (k === "primary" ? "fg" : kebab(k)), // text-fg, text-body, text-muted …
  brand: (k) => (k === "primary" ? "brand" : kebab(k)), // bg-brand, text-accent, text-green …
  status: (k) => kebab(k), // text-warning, text-danger, bg-danger-solid …
  overlay: (k) => `overlay-${kebab(k)}`,
  heat: (k) => `heat-${k}`, // bg-heat-0 (no activity) … bg-heat-4 (most)
};

export function buildTheme() {
  const base = read("src/design-tokens.json");
  const ext = read("src/extensions.json");
  const motion = read("src/motion.json");
  const lines = [];
  const add = (name, value, src) =>
    lines.push(`  --${name}: ${value};${src ? ` /* ${src} */` : ""}`);
  const seen = new Set();
  const addUnique = (name, value, src) => {
    if (seen.has(name)) throw new Error(`Duplicate theme variable --${name}`);
    seen.add(name);
    add(name, value, src);
  };

  lines.push(
    "  /* Drop Tailwind's default palette and scales: only design values are available. */",
  );
  for (const ns of ["color", "radius", "text", "tracking", "font", "shadow", "container"]) {
    lines.push(`  --${ns}-*: initial;`);
  }

  lines.push("", "  /* Colours */");
  for (const [origin, src] of [
    [base.color, "tokens.json"],
    [ext.color, "extensions.json"],
  ]) {
    for (const [group, values] of Object.entries(origin)) {
      const nameFor = COLOR_NAME[group];
      if (!nameFor) throw new Error(`Unknown colour group "${group}"`);
      for (const [key, value] of Object.entries(values)) {
        addUnique(`color-${nameFor(key)}`, value, `${src}: color.${group}.${key}`);
      }
    }
  }
  addUnique("color-transparent", "transparent");
  addUnique("color-current", "currentColor");

  lines.push("", "  /* Fonts (next/font/local sets the --font-*-face variables on <html>) */");
  addUnique(
    "font-heading",
    `var(--font-heading-face), "${base.font.heading}", system-ui, sans-serif`,
  );
  addUnique("font-body", `var(--font-body-face), "${base.font.body}", system-ui, sans-serif`);
  addUnique(
    "font-mono",
    `var(--font-mono-face), "${base.font.mono}", ui-monospace, SFMono-Regular, Menlo, monospace`,
  );

  lines.push("", "  /* Font sizes: one step per size used in the design (text-15 = 15px) */");
  for (const [k, v] of Object.entries(ext.fontSize)) addUnique(`text-${k}`, v);

  lines.push("", "  /* Letter spacing */");
  for (const [k, v] of Object.entries(ext.tracking)) addUnique(`tracking-${k}`, v);

  lines.push("", "  /* Radii */");
  const radius = { ...base.radius, ...ext.radius };
  for (const [k, v] of Object.entries(radius)) addUnique(`radius-${kebab(k)}`, v);

  lines.push("", "  /* Shadows: the design's, then the three elevation levels (motion.json) */");
  for (const [k, v] of Object.entries(ext.shadow)) addUnique(`shadow-${kebab(k)}`, v);
  for (const [k, v] of Object.entries(motion.shadow)) addUnique(`shadow-${kebab(k)}`, v);

  lines.push(
    "",
    "  /* Easing curves (ease-standard, ease-enter, ease-exit); Tailwind's own stay */",
  );
  for (const [k, v] of Object.entries(motion.easing)) addUnique(`ease-${kebab(k)}`, v);

  lines.push("", "  /* Layout */");
  addUnique("container-page", base.layout.containerMax);
  addUnique("container-narrow", ext.layout.containerNarrow);
  addUnique("container-sidebar", ext.layout.sidebar);

  // Not Tailwind namespaces: exposed as plain custom properties and used through utilities in theme.css consumers.
  const extra = [];
  extra.push(`  --page-padding-x: ${base.layout.pagePaddingX};`);
  for (const [k, v] of Object.entries(motion.duration))
    extra.push(`  --duration-${kebab(k)}: ${v};`);
  extra.push(`  --stagger: ${motion.stagger};`);
  extra.push(`  --gradient-cta: ${base.gradient.cta};`);
  extra.push(`  --gradient-cta-text: ${base.gradient.ctaText};`);
  for (const [k, v] of Object.entries(ext.gradient)) {
    if (typeof v === "string") extra.push(`  --gradient-${kebab(k)}: ${v};`);
    else
      for (const [k2, v2] of Object.entries(v))
        extra.push(`  --gradient-${kebab(k)}-${kebab(k2)}: ${v2};`);
  }

  // One background-image utility per gradient: bg-gradient-cta, bg-gradient-cover-navy …
  const utilities = extra
    .map((l) => /--(gradient-[a-z0-9-]+):/.exec(l)?.[1])
    .filter((n) => n && n !== "gradient-cta-text")
    .map((n) => `@utility bg-${n} {\n  background-image: var(--${n});\n}`);

  // One transition-duration utility per motion duration: duration-fast, duration-base, duration-slow.
  for (const k of Object.keys(motion.duration).filter((k) => k !== "entrance"))
    utilities.push(
      `@utility duration-${kebab(k)} {\n  transition-duration: var(--duration-${kebab(k)});\n}`,
    );

  return [
    "/* GENERATED by packages/tokens/scripts/build-theme.mjs — do not edit by hand. */",
    "",
    "@theme {",
    ...lines,
    "}",
    "",
    ":root {",
    ...extra,
    "}",
    "",
    ...utilities.flatMap((u) => [u, ""]),
  ].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(join(root, "generated/theme.css"), buildTheme());
  console.log("wrote generated/theme.css");
}
