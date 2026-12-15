#!/usr/bin/env node
/**
 * Screenshots every designed route at 1440px and 390px and compares it with the design
 * package's renders (design/screenshots/{desktop,mobile}/<Name>.png).
 *
 *   pnpm visual                                  # design package at ../kubesec-ui-design
 *   pnpm visual --design ~/kubesec-ui-design-v2.1
 *   pnpm visual --only Dashboard,Profile --out visual-report/v1 --design <v1 package>
 *
 * Needs the built apps (`pnpm build`). It starts them with the fixture API (stack.ts), or uses
 * running servers at WEB_URL / ADMIN_URL.
 *
 * Output in e2e/visual-report/ (git-ignored): per screen the app screenshot, a diff image (red =
 * pixels that differ, faded = equal) and a side-by-side composite (design | app | diff); plus
 * report.md and report.json with the height difference and the share of differing pixels over
 * the overlapping area. The numbers are a guide for review, not a pass/fail gate: a section that
 * moved by a few pixels marks everything below it as different.
 */
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { servers as stack } from "../stack.ts";
import { ADMIN_URL, WEB_URL } from "../tests/env.ts";
import { signIn } from "../tests/helpers.ts";

const here = import.meta.dirname;
const root = resolve(here, "..", "..");
const { values: args } = parseArgs({
  // `pnpm visual -- --design …` passes the "--" through.
  args: process.argv.slice(2).filter((arg) => arg !== "--"),
  options: {
    design: { type: "string", default: resolve(root, "..", "kubesec-ui-design") },
    only: { type: "string" },
    out: { type: "string", default: resolve(here, "..", "visual-report") },
    threshold: { type: "string", default: "32" },
  },
});
const designDir = resolve(args.design.replace(/^~(?=$|\/)/, homedir()));
const shots = join(designDir, "design", "screenshots");
if (!existsSync(shots)) {
  console.error(`No design screenshots at ${shots}. Pass --design <design package folder>.`);
  process.exit(1);
}
const outDir = resolve(args.out);
const only = args.only ? new Set(args.only.split(",").map((s) => s.trim())) : null;
const threshold = Number(args.threshold);

const routes = JSON.parse(readFileSync(join(here, "..", "routes.json"), "utf8"));
const WIDTHS = [
  { name: "desktop", width: 1440, height: 900, scale: 0.5 },
  { name: "mobile", width: 390, height: 900, scale: 1 }, // the design renders are 390×900
];

/** Starts a server unless one already answers at its address. */
async function ensureServer({ name, command, url, env }) {
  if (await reachable(url)) return null;
  const [program, ...rest] = command.split(" ");
  const child = spawn(program, rest, {
    cwd: join(here, ".."),
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw new Error(`${name} server exited (build it first)`);
    if (await reachable(url)) return child;
    await new Promise((r) => setTimeout(r, 500));
  }
  child.kill();
  throw new Error(`${name} server did not start at ${url}`);
}

async function reachable(url) {
  try {
    await fetch(url, { redirect: "manual" });
    return true;
  } catch {
    return false;
  }
}

/** Runs in the browser: diffs two PNGs (data URLs) and draws the diff and the composite. */
async function diffInPage({ design, app, threshold, scale }) {
  const load = (src) =>
    new Promise((ok, fail) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = fail;
      img.src = src;
    });
  const [a, b] = await Promise.all([load(design), load(app)]);
  const w = Math.min(a.width, b.width);
  const h = Math.min(a.height, b.height);
  const pixels = (img) => {
    const c = new OffscreenCanvas(w, h);
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, w, h).data;
  };
  const pa = pixels(a);
  const pb = pixels(b);
  const diff = new OffscreenCanvas(w, Math.max(a.height, b.height));
  const dctx = diff.getContext("2d");
  dctx.fillStyle = "#ff00ff"; // rows only one image has
  dctx.fillRect(0, 0, diff.width, diff.height);
  const out = dctx.createImageData(w, h);
  let changed = 0;
  for (let i = 0; i < pa.length; i += 4) {
    const delta = Math.max(
      Math.abs(pa[i] - pb[i]),
      Math.abs(pa[i + 1] - pb[i + 1]),
      Math.abs(pa[i + 2] - pb[i + 2]),
    );
    if (delta > threshold) {
      changed++;
      out.data.set([255, 40, 40, 255], i);
    } else {
      const grey = (pb[i] + pb[i + 1] + pb[i + 2]) / 3;
      const v = 255 - (255 - grey) * 0.25;
      out.data.set([v, v, v, 255], i);
    }
  }
  dctx.putImageData(out, 0, 0);

  const gap = 16;
  const cw = Math.round((a.width + b.width + w + gap * 2) * scale);
  const ch = Math.round(Math.max(a.height, b.height) * scale);
  const comp = new OffscreenCanvas(cw, ch);
  const cctx = comp.getContext("2d");
  cctx.fillStyle = "#808080";
  cctx.fillRect(0, 0, cw, ch);
  cctx.drawImage(a, 0, 0, a.width * scale, a.height * scale);
  cctx.drawImage(b, (a.width + gap) * scale, 0, b.width * scale, b.height * scale);
  cctx.drawImage(diff, (a.width + b.width + gap * 2) * scale, 0, w * scale, diff.height * scale);

  const url = async (canvas) => {
    const blob = await canvas.convertToBlob({ type: "image/png" });
    const buf = new Uint8Array(await blob.arrayBuffer());
    let s = "";
    for (let i = 0; i < buf.length; i += 0x8000)
      s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  };
  return {
    designHeight: a.height,
    appHeight: b.height,
    changed: changed / (w * h),
    diff: await url(diff),
    composite: await url(comp),
  };
}

const servers = [];
for (const server of stack) servers.push(await ensureServer(server));
const browser = await chromium.launch();
const results = [];
try {
  const scratch = await browser.newPage();
  for (const [app, base] of [
    ["web", WEB_URL],
    ["admin", ADMIN_URL],
  ]) {
    for (const route of routes[app]) {
      if (!route.design || (only && !only.has(route.design))) continue;
      for (const size of WIDTHS) {
        const designPng = join(shots, size.name, `${route.design}.png`);
        if (!existsSync(designPng)) {
          results.push({ app, ...route, size: size.name, missing: true });
          continue;
        }
        const ctx = await browser.newContext({
          viewport: { width: size.width, height: size.height },
          reducedMotion: "reduce",
          baseURL: base,
        });
        const page = await ctx.newPage();
        try {
          if (route.session) await signIn(page, { app });
          await page.goto(base + route.path, { waitUntil: "load" });
        } catch (error) {
          results.push({ app, ...route, size: size.name, error: String(error).split("\n")[0] });
          await ctx.close();
          continue;
        }
        await page.evaluate(() => document.fonts.ready);
        // xterm draws only while it is on screen: scroll through the page once, then back.
        await page.evaluate(async () => {
          const pause = () => new Promise((r) => setTimeout(r, 120));
          for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
            scrollTo(0, y);
            await pause();
          }
          scrollTo(0, 0);
          await pause();
        });
        // Let client components (xterm, hls.js) settle.
        await page.waitForTimeout(600);
        const appPng = await page.screenshot({
          fullPage: true,
          animations: "disabled",
          caret: "hide",
        });
        await ctx.close();

        const name = `${size.name}-${route.design}`;
        const result = await scratch.evaluate(diffInPage, {
          design: `data:image/png;base64,${readFileSync(designPng).toString("base64")}`,
          app: `data:image/png;base64,${appPng.toString("base64")}`,
          threshold,
          scale: size.scale,
        });
        mkdirSync(join(outDir, "app"), { recursive: true });
        mkdirSync(join(outDir, "diff"), { recursive: true });
        mkdirSync(join(outDir, "side-by-side"), { recursive: true });
        writeFileSync(join(outDir, "app", `${name}.png`), appPng);
        writeFileSync(join(outDir, "diff", `${name}.png`), Buffer.from(result.diff, "base64"));
        writeFileSync(
          join(outDir, "side-by-side", `${name}.png`),
          Buffer.from(result.composite, "base64"),
        );
        const row = {
          app,
          path: route.path,
          design: route.design,
          size: size.name,
          designHeight: result.designHeight,
          appHeight: result.appHeight,
          changed: Number((result.changed * 100).toFixed(2)),
        };
        results.push(row);
        console.log(
          `${row.changed.toFixed(2).padStart(6)}%  Δh ${String(row.appHeight - row.designHeight).padStart(5)}  ${name}`,
        );
      }
    }
  }
} finally {
  await browser.close();
  for (const s of servers) s?.kill();
}

const version = existsSync(join(designDir, "VERSION.txt"))
  ? readFileSync(join(designDir, "VERSION.txt"), "utf8").split("\n")[0].trim()
  : "(no VERSION.txt)";
const lines = [
  `# Visual comparison`,
  ``,
  `Design: \`${designDir}\` — ${version}. Pixel threshold: channel delta > ${threshold}.`,
  ``,
  `| Screen | Width | Route | Design h | App h | Δh | Differing pixels |`,
  `| --- | --- | --- | ---: | ---: | ---: | ---: |`,
  ...results.map((r) =>
    r.missing || r.error
      ? `| ${r.design} | ${r.size} | \`${r.path}\` | — | — | — | ${r.error ?? "no design render"} |`
      : `| [${r.design}](side-by-side/${r.size}-${r.design}.png) | ${r.size} | \`${r.path}\` | ${r.designHeight} | ${r.appHeight} | ${r.appHeight - r.designHeight} | ${r.changed}% |`,
  ),
  ``,
];
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "report.md"), lines.join("\n"));
writeFileSync(
  join(outDir, "report.json"),
  JSON.stringify({ designDir, version, results }, null, 2),
);
console.log(`\nReport: ${join(outDir, "report.md")}`);
