import type { IncomingHttpHeaders, IncomingMessage } from "node:http";
import type { Paths, Schemas } from "@kubesec/api-client";
import type { Locale } from "@kubesec/i18n";

/** What a handler gets: the caller (Keycloak's `sub`, `null` when signed out) and the request. */
export type Call = {
  user: string | null;
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
  /** The body as it came, for a route that takes a file (`POST /admin/media`). */
  bytes: Buffer;
  /** The request's `Content-Type`, without parameters. */
  contentType: string;
  /** The request's language (Accept-Language, else uz), as core-api negotiates it (D-198). */
  locale: Locale;
  headers: IncomingHttpHeaders;
};

/**
 * Content (courses, lessons, labs) exists in Uzbek only until phase 2. The server sets
 * `localeFallback` per request: true when the request asked for another language.
 */
export const UZBEK = { locale: "uz", localeFallback: false } as const;

/** An answer that is a file (an uploaded image), sent with its own content type. */
export class Binary {
  readonly contentType: string;
  readonly bytes: Buffer;
  /** Set for a file that is always a download (a CTF attachment): its name. */
  readonly download?: string;
  constructor(contentType: string, bytes: Buffer, download?: string) {
    this.contentType = contentType;
    this.bytes = bytes;
    this.download = download;
  }
}

/** An error answer of the API (problem+json). */
export class Fail extends Error {
  readonly problem: Schemas["Problem"];
  /** Headers of the answer besides the problem, such as `Retry-After` of a 429. */
  headers?: Record<string, string>;
  constructor(status: number, code: string, detail = code) {
    super(detail);
    this.problem = { type: "about:blank", title: code, status, code, detail };
  }
}

export const notFound = () => new Fail(404, "not-found");

/** The `sub` of the caller; 401 when signed out. */
export function signedIn({ user }: Call): string {
  if (!user) throw new Fail(401, "unauthorized");
  return user;
}

type Json<R> = R extends { content: { "application/json": infer B } }
  ? B
  : R extends { content: { "text/csv": infer B } | { "text/markdown": infer B } }
    ? B
    : R extends { content: { "image/*": unknown } | { "application/octet-stream": unknown } }
      ? Binary
      : void;
type Answer<O> = O extends { responses: infer R }
  ? { [S in keyof R]: S extends 200 | 201 | 202 | 204 ? Json<R[S]> : never }[keyof R]
  : never;
type Method = "get" | "post" | "put" | "patch" | "delete";

type Route = {
  method: string;
  pattern: RegExp;
  run: (call: Call) => unknown;
  /** The route answers only for these path parameters; another route may take the rest. */
  when?: (params: Record<string, string>) => boolean;
};

/** Path parameters core-api parses as UUIDs (OpenAPI `format: uuid`): `id`, `qid`, `*_id`. */
const UUID_PARAM = /^(id|qid|\w+_id)$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Paths whose `{id}` is a name, not a UUID: lab templates (`pss-fix-privileged`). */
const NAMED_ID = /^\/api\/v1\/admin\/labs\/templates\//;

/** Routes whose paths, methods and answers are checked against the API's OpenAPI document. */
export function router() {
  const routes: Route[] = [];
  const add =
    <M extends Method>(method: M) =>
    <P extends keyof Paths>(
      path: P,
      run: (call: Call) => Answer<Paths[P][M]>,
      /**
       * Limits the route to some values of its path parameters (one course, some lesson ids),
       * so that a fixture file can serve its own samples under a path another file serves too.
       * Such a route is registered before the general one.
       */
      when?: Route["when"],
    ) => {
      const pattern = new RegExp(`^${path.replace(/\{(\w+)\}/g, "(?<$1>[^/]+)")}$`);
      routes.push({ method: method.toUpperCase(), pattern, run, when });
    };
  return {
    get: add("get"),
    post: add("post"),
    put: add("put"),
    patch: add("patch"),
    delete: add("delete"),
    find(method: string, pathname: string) {
      for (const route of routes) {
        const match = route.method === method ? route.pattern.exec(pathname) : null;
        if (!match) continue;
        const params = Object.entries(match.groups ?? {}).map(
          ([k, v]) => [k, decodeURIComponent(v)] as const,
        );
        if (route.when && !route.when(Object.fromEntries(params))) continue;
        // As core-api (axum's Path rejection, platform::http): 400 "bad-request", never a 404.
        const named = NAMED_ID.test(pathname);
        const bad = params.find(([k, v]) => !named && UUID_PARAM.test(k) && !UUID.test(v));
        if (bad) {
          const detail = `Cannot parse \`${bad[0]}\` with value \`${bad[1]}\`: UUID parsing failed`;
          return {
            run: () => {
              throw new Fail(400, "bad-request", detail);
            },
            params: {},
          };
        }
        return { run: route.run, params: Object.fromEntries(params) };
      }
      return null;
    },
  };
}

export async function readBytes(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

export const readBody = async (request: IncomingMessage) =>
  (await readBytes(request)).toString("utf8");

/** A stable UUID for a fixture. */
export const id = (n: number) =>
  `00000000-0000-7000-8000-${n.toString(16).padStart(12, "0")}` as const;

/** State per signed-in user, so tests that run together do not see each other. */
export function perUser<T>(create: (user: string) => T) {
  const all = new Map<string, T>();
  return (user: string): T => {
    const known = all.get(user);
    if (known) return known;
    const created = create(user);
    all.set(user, created);
    return created;
  };
}

export const page = <T>(items: T[]) => ({ items, nextCursor: null });
