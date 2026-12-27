/**
 * Stands in for core-api and Keycloak in the browser suite:
 *   node api/server.ts [port]
 * The answers are fixtures typed with the API's OpenAPI types; what a test changes is kept per
 * signed-in user, in memory.
 */
import { createServer } from "node:http";
import { isLocale, negotiateLocale } from "@kubesec/i18n";
import { admin } from "./admin.ts";
import { beta, signUpsOf, uninvited } from "./beta.ts";
import { classroom } from "./classroom.ts";
import { ctf, ctfControl, ctfStream } from "./ctf.ts";
import { catalog } from "./catalog.ts";
import { content, contentControl } from "./content.ts";
import { docs } from "./docs.ts";
import { feedback, feedbackReceived } from "./feedback.ts";
import { forum } from "./forum.ts";
import { Binary, Fail, readBody, readBytes, router } from "./http.ts";
import { control, labEvents, labs } from "./labs.ts";
import { labsAdmin } from "./labs-admin.ts";
import { checkoutCalls, learner, settingsOf } from "./learner.ts";
import { live, liveControl } from "./live.ts";
import { localeClaimOf, oidc, subjectOf } from "./oidc.ts";
import { forgetPage, pages } from "./pages.ts";
import { visual, visualCalls, visualControl } from "./visual.ts";
import { teach, teachControl } from "./teach.ts";

const port = Number(process.argv[2] ?? 4010);
const origin = `http://127.0.0.1:${port}`;
const issuer = `${origin}/realms/kubesec`;

const routes = router();
/** Users whose profile exists: the first request of a user creates it. */
const profiles = new Set<string>();
// First: its course answers under paths the learner fixture serves for every other course.
visual(routes);
catalog(routes);
docs(routes);
learner(routes);
forum(routes);
admin(routes);
classroom(routes);
live(routes);
labs(routes);
labsAdmin(routes);
pages(routes);
content(routes);
teach(routes);
ctf(routes);
feedback(routes);
beta(routes);

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", origin);
  if (url.href.startsWith(issuer)) return oidc(request, response, url, issuer);

  const locale = negotiateLocale(request.headers["accept-language"]);
  // Content answers in the language it has (Uzbek for now) and says when that is not the
  // request's (backend contract: `locale` plus `localeFallback`).
  function fallback(this: Record<string, unknown>, key: string, value: unknown) {
    return key === "localeFallback" ? this.locale !== locale : value;
  }
  const send = (status: number, value?: unknown, headers: Record<string, string> = {}) => {
    if (value instanceof Binary && value.download !== undefined) {
      // As core-api serves a CTF attachment (D-237): a download, whatever the file is.
      response.writeHead(status, {
        "content-type": "application/octet-stream",
        "content-disposition": `attachment; filename="${value.download.replace(/["\\]/g, "_")}"`,
        "content-length": String(value.bytes.length),
        "x-content-type-options": "nosniff",
      });
      return response.end(value.bytes);
    }
    if (value instanceof Binary) {
      // As core-api serves an upload: its stored type, never sniffed, cacheable for good.
      response.writeHead(status, {
        "content-type": value.contentType,
        "cache-control": "public, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      });
      return response.end(value.bytes);
    }
    if (typeof value === "string") {
      response.writeHead(status, { "content-type": "text/csv; charset=utf-8" });
      return response.end(value);
    }
    const type = status >= 400 ? "application/problem+json" : "application/json";
    response.writeHead(status, { "content-type": type, ...headers });
    response.end(value === undefined ? undefined : JSON.stringify(value, fallback));
  };
  if (url.pathname === "/healthz") return send(200, { status: "ok" });
  // For the tests: how often a user's session called checkout (not an API route).
  if (url.pathname === "/e2e/checkouts")
    return send(200, { calls: checkoutCalls.get(url.searchParams.get("user") ?? "") ?? 0 });

  // For the tests: what the web app sent to sign an address up with a code (not an API route).
  if (url.pathname === "/e2e/sign-ups")
    return send(200, signUpsOf(url.searchParams.get("email") ?? ""));

  // For the tests: how often a user's visual lesson was reported complete (not an API route).
  // POST saves a user's working copy as another person would.
  if (url.pathname === "/e2e/visual") {
    const user = url.searchParams.get("user") ?? "";
    if (request.method !== "POST") return send(200, visualCalls(user));
    try {
      return send(200, visualControl(user, JSON.parse(await readBody(request))));
    } catch (error) {
      return send(error instanceof Fail ? error.problem.status : 400);
    }
  }

  // For the tests: what core-api got from the feedback dialog with this text (not an API route).
  if (url.pathname === "/e2e/feedback") {
    return send(200, { received: feedbackReceived(url.searchParams.get("text") ?? "") });
  }

  // For the tests: a user's settings, the profile language among them (not an API route).
  // POST changes them, as another device would.
  if (url.pathname === "/e2e/settings") {
    const settings = settingsOf(url.searchParams.get("user") ?? "");
    if (request.method === "POST") Object.assign(settings, JSON.parse(await readBody(request)));
    return send(200, settings);
  }

  // For the tests: moves a user's lab session as the lab services would (not an API route).
  if (url.pathname === "/e2e/labs" && request.method === "POST") {
    const text = await readBody(request);
    return send(200, control(url.searchParams.get("user") ?? "", text ? JSON.parse(text) : {}));
  }
  // For the tests: a video changed on YouTube itself, or YouTube away (not an API route).
  if (url.pathname === "/e2e/live" && request.method === "POST") {
    const body = JSON.parse(await readBody(request)) as Parameters<typeof liveControl>[1];
    return send(200, liveControl(url.searchParams.get("user") ?? "", body));
  }
  // For the tests: takes one language of a user's About page away (not an API route).
  if (url.pathname === "/e2e/pages" && request.method === "POST") {
    const { locale: language } = JSON.parse(await readBody(request)) as { locale?: unknown };
    try {
      return send(200, forgetPage(url.searchParams.get("user") ?? "", language));
    } catch (error) {
      return send(400, error instanceof Fail ? error.problem : undefined);
    }
  }
  // For the tests: another person saves or deletes a text's working copy (not an API route).
  if (url.pathname === "/e2e/content" && request.method === "POST") {
    try {
      const body = JSON.parse(await readBody(request)) as Parameters<typeof contentControl>[1];
      return send(200, contentControl(url.searchParams.get("user") ?? "", body));
    } catch (error) {
      return send(error instanceof Fail ? error.problem.status : 400);
    }
  }
  // For the tests: what other people do to a teacher's texts and public page (not an API route).
  if (url.pathname === "/e2e/teach" && request.method === "POST") {
    try {
      const body = JSON.parse(await readBody(request)) as Parameters<typeof teachControl>[1];
      return send(200, teachControl(url.searchParams.get("user") ?? "", body));
    } catch (error) {
      return send(error instanceof Fail ? error.problem.status : 400);
    }
  }
  // For the tests: moves a user's CTF event as other people and time would (not an API route).
  if (url.pathname === "/e2e/ctf" && request.method === "POST") {
    try {
      const body = JSON.parse(await readBody(request)) as Parameters<typeof ctfControl>[1];
      return send(200, ctfControl(url.searchParams.get("user") ?? "", body));
    } catch (error) {
      return send(error instanceof Fail ? error.problem.status : 400);
    }
  }
  const bearer = request.headers.authorization?.replace(/^Bearer /, "");
  if (labEvents(request, response, url.pathname, bearer ? subjectOf(bearer) : null)) return;
  if (ctfStream(request, response, url.pathname, bearer ? subjectOf(bearer) : null)) return;

  try {
    const route = routes.find(request.method ?? "GET", url.pathname);
    if (!route) throw new Fail(404, "no-fixture", `${request.method} ${url.pathname}`);
    const token = request.headers.authorization?.replace(/^Bearer /, "");
    const user = token ? subjectOf(token) : null;
    // As core-api does (backend D-198, D-199): a new profile's language is the token's `locale`
    // (picked on the sign-in page) when it is one of ours, else the first request's
    // Accept-Language (uz without a match).
    if (user && token && !profiles.has(user)) {
      profiles.add(user);
      const claim = localeClaimOf(token)?.split(/[-_]/)[0];
      settingsOf(user).locale = claim && isLocale(claim) ? claim : locale;
    }
    // The closed beta: no profile for an account that nobody invited (backend D-290).
    if (uninvited(user)) throw new Fail(403, "invite-only");
    const bytes = await readBytes(request);
    const contentType = (request.headers["content-type"] ?? "").split(";")[0]?.trim() ?? "";
    // A file is passed on as it came; everything else the API takes is JSON.
    const file = contentType.startsWith("image/") || contentType === "application/octet-stream";
    const json = !file && bytes.length > 0;
    const answer = route.run({
      user,
      params: route.params,
      query: url.searchParams,
      body: json ? JSON.parse(bytes.toString("utf8")) : undefined,
      bytes,
      contentType,
      locale,
      headers: request.headers,
    });
    send(answer === undefined ? 204 : 200, answer);
  } catch (error) {
    if (!(error instanceof Fail)) console.error(error);
    const { problem } = error instanceof Fail ? error : new Fail(500, "internal");
    if (problem.code === "no-fixture") console.error("no fixture:", problem.detail);
    send(problem.status, problem, error instanceof Fail ? error.headers : undefined);
  }
}).listen(port, "127.0.0.1", () => console.log(`fixture API on ${origin}`));
