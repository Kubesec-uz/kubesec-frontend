#!/usr/bin/env node
// Serves a built app's standalone output for local checks and the e2e suite:
//   node scripts/serve-standalone.mjs <web|admin> [port]
// Run `pnpm --filter @kubesec/<app> build` first. Like `next start`, it serves .next/static and
// public/ (including the dev-only HLS stream when it exists). The Docker image does not use this.
import { spawn } from "node:child_process";
import { cpSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const [app = "web", port = app === "admin" ? "3001" : "3000"] = process.argv.slice(2);
if (!["web", "admin"].includes(app)) {
  console.error("usage: serve-standalone.mjs <web|admin> [port]");
  process.exit(2);
}
const appDir = join(import.meta.dirname, "..", "apps", app);
const standalone = join(appDir, ".next", "standalone");
const target = join(standalone, "apps", app);
if (!existsSync(join(target, "server.js"))) {
  console.error(`No build found: run "pnpm --filter @kubesec/${app} build" first.`);
  process.exit(1);
}
for (const [from, to] of [
  [join(appDir, ".next", "static"), join(target, ".next", "static")],
  [join(appDir, "public"), join(target, "public")],
]) {
  rmSync(to, { recursive: true, force: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}
const server = spawn(process.execPath, [join(target, "server.js")], {
  stdio: "inherit",
  env: { ...process.env, PORT: port, HOSTNAME: process.env.HOSTNAME ?? "127.0.0.1" },
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));
