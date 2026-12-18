/**
 * The client code an app ships to its users, each module once (gzip):
 *
 *   node perf/shipped.ts [repository root]
 *
 * "All JS on disk" (measure.ts) counts a module again in every route chunk Turbopack copies it
 * into, and counts routes nobody downloads (/dev/states answers 404 outside development and the
 * sample-data builds). Here: the chunks that the routes outside /dev load (from the client
 * reference manifests of the build), split into Turbopack's modules, each module once,
 * concatenated and gzipped as one stream; and every CSS file. measure.ts adds it to its output.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { gzipSync } from "node:zlib";

type Manifest = Record<string, { entryJSFiles?: Record<string, string[]> }>;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/** The JS chunks that routes outside /dev load. */
function chunks(next: string) {
  const used = new Set<string>();
  for (const file of files(join(next, "server", "app"))) {
    if (!file.endsWith("_client-reference-manifest.js")) continue;
    const context = { globalThis: {} as { __RSC_MANIFEST?: Manifest } };
    vm.createContext(context);
    vm.runInContext(readFileSync(file, "utf8"), context);
    for (const [route, manifest] of Object.entries(context.globalThis.__RSC_MANIFEST ?? {})) {
      if (route.startsWith("/dev/")) continue;
      for (const chunk of Object.values(manifest.entryJSFiles ?? {}).flat()) used.add(chunk);
    }
  }
  return used;
}

/** Turbopack chunks push `[script, id, factory, id, factory, …]`: the modules by id. */
function modules(next: string) {
  const byId = new Map<string, string>();
  for (const chunk of chunks(next)) {
    const source = readFileSync(join(next, chunk), "utf8");
    const starts = [...source.matchAll(/[,[](\d{2,6}),(?=\(?[a-zA-Z_$,()]*\)?=>|function)/g)];
    starts.forEach((start, i) => {
      byId.set(start[1]!, source.slice(start.index, starts[i + 1]?.index ?? source.length));
    });
  }
  return byId;
}

export function shipped(app: string) {
  const next = join(app, ".next");
  const css = files(join(next, "static"))
    .filter((file) => file.endsWith(".css"))
    .map((file) => readFileSync(file, "utf8"));
  return {
    js: gzipSync([...modules(next).values()].join("\n")).length,
    css: gzipSync(css.join("\n")).length,
  };
}

if (import.meta.main) {
  const root = process.argv[2] ?? join(import.meta.dirname, "..", "..");
  for (const app of ["web", "admin"])
    console.log(app, JSON.stringify(shipped(join(root, "apps", app))));
}
