/**
 * Bundle sizes and Lighthouse scores of the last build of both apps, so a change can be compared
 * with the state before it (docs/motion/README.md):
 *
 *   NEXT_PUBLIC_USE_MOCKS=true NEXT_PUBLIC_LESSON_HLS_URL=/dev-hls/lesson.m3u8 \
 *     pnpm --filter @kubesec/web --filter @kubesec/admin build
 *   LIGHTHOUSE=/path/to/lighthouse CHROME_PATH=/path/to/chrome \
 *     pnpm --filter @kubesec/e2e perf ../docs/motion/after.json
 *
 * It starts the fixture API and both standalone servers (as the browser suite does), signs in
 * through the fixture's identity server for the pages that need a session, and runs Lighthouse
 * RUNS times per page in the mobile and the desktop setting (the median is kept). Lighthouse is
 * not a dependency of this repository: pass its command in LIGHTHOUSE. ONLY=landing,lesson limits
 * Lighthouse to those pages (for a quick look while working; the bundle sizes are always measured).
 * REPORTS=<dir> also keeps every Lighthouse report there (<setting>-<page>-<run>.json), to see
 * what makes a score.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "@playwright/test";
import { servers } from "../stack.ts";
import { shipped } from "./shipped.ts";
import { ADMIN_URL, WEB_URL } from "../tests/env.ts";
import { signIn } from "../tests/helpers.ts";

const RUNS = Number(process.env.RUNS ?? 3);
const ONLY = process.env.ONLY?.split(",");
const out = process.argv[2];
if (!out) {
  console.error("usage: node perf/measure.ts <out.json>");
  process.exit(2);
}
const lighthouse = process.env.LIGHTHOUSE;
const root = join(import.meta.dirname, "..", "..");

type App = "web" | "admin";
const PAGES: { name: string; app: App; path: string; session: boolean }[] = [
  { name: "landing", app: "web", path: "/", session: false },
  { name: "dashboard", app: "web", path: "/learn", session: true },
  {
    name: "lesson",
    app: "web",
    path: "/learn/pod-security-standards/privileged-baseline-restricted",
    session: true,
  },
  { name: "admin overview", app: "admin", path: "/", session: true },
];
const base = (app: App) => (app === "web" ? WEB_URL : ADMIN_URL);

// ── Servers ──────────────────────────────────────────────────────────────────────────────────

async function startServers() {
  const children: ChildProcess[] = [];
  for (const server of servers) {
    const child = spawn("sh", ["-c", server.command], {
      cwd: join(root, "e2e"),
      env: { ...process.env, ...server.env },
      stdio: "ignore",
      detached: true,
    });
    children.push(child);
    const until = Date.now() + 60_000;
    for (;;) {
      const ok = await fetch(server.url).then(
        (r) => r.status < 500,
        () => false,
      );
      if (ok) break;
      if (Date.now() > until) throw new Error(`${server.name} did not start`);
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return () => {
    for (const child of children) if (child.pid) process.kill(-child.pid, "SIGTERM");
  };
}

/** The Cookie header of a fresh signed-in session (learner on web, administrator on admin). */
async function sessionCookie(app: App) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ baseURL: base(app) });
  await signIn(page, { app, to: app === "admin" ? "/" : "/learn" });
  const cookies = await page.context().cookies(base(app));
  await browser.close();
  return cookies.map((c) => `${c.name}=${c.value}`).join("; ");
}

// ── Bundle sizes ─────────────────────────────────────────────────────────────────────────────

const gz = (file: string) => gzipSync(readFileSync(file)).length;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** Every JS and CSS file the build emitted for the browser, gzipped one by one. */
function staticTotals(app: App) {
  const files = walk(join(root, "apps", app, ".next", "static"));
  const sum = (ext: string) => files.filter((f) => f.endsWith(ext)).reduce((n, f) => n + gz(f), 0);
  return { js: sum(".js"), css: sum(".css") };
}

/** The JS and CSS that the page's HTML loads (scripts loaded later on demand are not counted). */
async function firstLoad(app: App, path: string, cookie: string) {
  const html = await fetch(base(app) + path, { headers: { cookie } }).then((r) => r.text());
  const assets = new Set(
    [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+\.(?:js|css))/g)].map((m) => m[1]!),
  );
  let js = 0;
  let css = 0;
  for (const asset of assets) {
    const size = gz(join(root, "apps", app, ".next", asset.replace("/_next/", "")));
    if (asset.endsWith(".js")) js += size;
    else css += size;
  }
  return { js, css };
}

// ── Lighthouse ───────────────────────────────────────────────────────────────────────────────

type Run = { performance: number; accessibility: number; lcp: number; cls: number; tbt: number };

function runLighthouse(url: string, cookie: string, desktop: boolean, name: string): Promise<Run> {
  const args = [
    url,
    "--output=json",
    "--output-path=stdout",
    "--quiet",
    "--only-categories=performance,accessibility",
    "--chrome-flags=--headless=new --no-sandbox",
    ...(desktop ? ["--preset=desktop"] : []),
    ...(cookie ? [`--extra-headers=${JSON.stringify({ Cookie: cookie })}`] : []),
  ];
  return new Promise((resolve, reject) => {
    const child = spawn(lighthouse!, args, { stdio: ["ignore", "pipe", "inherit"] });
    let json = "";
    child.stdout.on("data", (d: Buffer) => (json += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(`lighthouse exited with ${code} for ${url}`));
      const report = JSON.parse(json);
      if (process.env.REPORTS) writeFileSync(join(process.env.REPORTS, `${name}.json`), json);
      const audit = (id: string) => report.audits[id].numericValue as number;
      resolve({
        performance: Math.round(report.categories.performance.score * 100),
        accessibility: Math.round(report.categories.accessibility.score * 100),
        lcp: Math.round(audit("largest-contentful-paint")),
        cls: Number(audit("cumulative-layout-shift").toFixed(3)),
        tbt: Math.round(audit("total-blocking-time")),
      });
    });
  });
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1]!;

// ── Main ─────────────────────────────────────────────────────────────────────────────────────

const stop = await startServers();
try {
  const cookies: Record<App, string> = {
    web: await sessionCookie("web"),
    admin: await sessionCookie("admin"),
  };
  const result = {
    date: new Date().toISOString(),
    commit: process.env.COMMIT ?? "",
    bundle: {} as Record<string, unknown>,
    lighthouse: {} as Record<string, Record<string, Run & { runs: Run[] }>>,
  };
  for (const app of ["web", "admin"] as const) {
    const pages: Record<string, { js: number; css: number }> = {};
    for (const page of PAGES.filter((p) => p.app === app))
      pages[page.name] = await firstLoad(app, page.path, page.session ? cookies[app] : "");
    result.bundle[app] = {
      all: staticTotals(app),
      shipped: shipped(join(root, "apps", app)),
      firstLoad: pages,
    };
  }
  if (lighthouse) {
    for (const [setting, desktop] of [
      ["mobile", false],
      ["desktop", true],
    ] as const) {
      result.lighthouse[setting] = {};
      for (const page of PAGES.filter((p) => !ONLY || ONLY.includes(p.name))) {
        const runs: Run[] = [];
        for (let i = 0; i < RUNS; i++)
          runs.push(
            await runLighthouse(
              base(page.app) + page.path,
              page.session ? cookies[page.app] : "",
              desktop,
              `${setting}-${page.name.replaceAll(" ", "-")}-${i + 1}`,
            ),
          );
        const pick = (key: keyof Run) => median(runs.map((r) => r[key]));
        result.lighthouse[setting][page.name] = {
          performance: pick("performance"),
          accessibility: pick("accessibility"),
          lcp: pick("lcp"),
          cls: pick("cls"),
          tbt: pick("tbt"),
          runs,
        };
        console.log(setting, page.name, JSON.stringify(result.lighthouse[setting][page.name]));
      }
    }
  }
  writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result.bundle, null, 2));
} finally {
  stop();
}
