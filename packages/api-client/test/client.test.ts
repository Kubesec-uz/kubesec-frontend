import { readFileSync } from "node:fs";
import openapiTS, { astToString } from "openapi-typescript";
import { describe, expect, it } from "vitest";
import { allPages, ApiError, createApiClient, isApiError, unwrap } from "../src/index";

const file = (path: string) => new URL(`../${path}`, import.meta.url);

/** A client whose requests are answered by `answer`; the requests are collected. */
function client(answer: () => Response, token?: string) {
  const requests: Request[] = [];
  const api = createApiClient({
    baseUrl: "http://api.test/",
    token,
    fetch: async (request) => {
      requests.push(request);
      return answer();
    },
  });
  return { api, requests };
}

const problem = {
  type: "https://kubesec.uz/problems/not-found",
  title: "Not found",
  status: 404,
  code: "not-found",
  detail: "course not found",
};

describe("generated types", () => {
  // Generating from the 650 kB document takes 0.4 s on a laptop, and took 5.2 s on a CI runner
  // busy with the other packages' tasks (run of 2026-12-23), past vitest's default of 5 s.
  it("match openapi.json", { timeout: 60_000 }, async () => {
    const ast = await openapiTS(file("openapi.json"));
    const generated = readFileSync(file("src/generated/schema.ts"), "utf8");
    expect(generated.endsWith(astToString(ast))).toBe(true);
  });
});

describe("unwrap", () => {
  it("returns the body and sends the token", async () => {
    const { api, requests } = client(() => Response.json({ slug: "pod" }), "secret");
    const course = await unwrap(
      api.GET("/api/v1/courses/{slug}", { params: { path: { slug: "pod security" } } }),
    );
    expect(course.slug).toBe("pod");
    expect(requests[0]!.url).toBe("http://api.test/api/v1/courses/pod%20security");
    expect(requests[0]!.headers.get("authorization")).toBe("Bearer secret");
  });

  it("sends no authorization header without a token", async () => {
    const { api, requests } = client(() => Response.json([]));
    await unwrap(api.GET("/api/v1/docs"));
    expect(requests[0]!.headers.has("authorization")).toBe(false);
  });

  it("accepts an empty answer", async () => {
    const { api } = client(() => new Response(null, { status: 204 }), "t");
    const result = await unwrap(api.POST("/api/v1/me/notifications/read", { body: {} }));
    expect(result).toBeUndefined();
  });

  it("throws the problem document", async () => {
    const { api } = client(() => Response.json(problem, { status: 404 }));
    const error = await unwrap(
      api.GET("/api/v1/courses/{slug}", { params: { path: { slug: "x" } } }),
    ).catch((e: unknown) => e);
    expect(isApiError(error, 404)).toBe(true);
    expect(isApiError(error, 500)).toBe(false);
    expect(error).toMatchObject({ code: "not-found", message: "course not found" });
  });

  it("copes with an error page that is not from the API", async () => {
    const { api } = client(() => new Response("<h1>Bad gateway</h1>", { status: 502 }));
    const error = await unwrap(api.GET("/api/v1/docs")).catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 502, code: "unknown" });
  });

  it("reports an API that does not answer as status 0", async () => {
    const { api } = client(() => {
      throw new TypeError("fetch failed");
    });
    const error = await unwrap(api.GET("/api/v1/docs")).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: "unreachable" });
  });
});

describe("allPages", () => {
  it("follows the cursor and stops at the limit", async () => {
    const load = async (cursor?: string) => {
      const n = Number(cursor ?? 0);
      return { items: [n], nextCursor: n < 4 ? String(n + 1) : null };
    };
    expect(await allPages(load)).toEqual([0, 1, 2, 3, 4]);
    expect(await allPages(load, 2)).toEqual([0, 1]);
  });
});
