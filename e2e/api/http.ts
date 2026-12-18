import type { IncomingMessage } from "node:http";
import type { Paths, Schemas } from "@kubesec/api-client";

/** What a handler gets: the caller (Keycloak's `sub`, `null` when signed out) and the request. */
export type Call = {
  user: string | null;
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
};

/** An error answer of the API (problem+json). */
export class Fail extends Error {
  readonly problem: Schemas["Problem"];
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
  : R extends { content: { "text/csv": infer B } }
    ? B
    : void;
type Answer<O> = O extends { responses: infer R }
  ? { [S in keyof R]: S extends 200 | 201 | 202 | 204 ? Json<R[S]> : never }[keyof R]
  : never;
type Method = "get" | "post" | "put" | "patch" | "delete";

type Route = { method: string; pattern: RegExp; run: (call: Call) => unknown };

/** Routes whose paths, methods and answers are checked against the API's OpenAPI document. */
export function router() {
  const routes: Route[] = [];
  const add =
    <M extends Method>(method: M) =>
    <P extends keyof Paths>(path: P, run: (call: Call) => Answer<Paths[P][M]>) => {
      const pattern = new RegExp(`^${path.replace(/\{(\w+)\}/g, "(?<$1>[^/]+)")}$`);
      routes.push({ method: method.toUpperCase(), pattern, run });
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
        const params = Object.entries(match.groups ?? {});
        return {
          run: route.run,
          params: Object.fromEntries(params.map(([k, v]) => [k, decodeURIComponent(v)])),
        };
      }
      return null;
    },
  };
}

export async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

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
