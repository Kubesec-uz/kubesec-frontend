import createClient, { type Client } from "openapi-fetch";
import type { components, paths } from "./generated/schema";

/** Request and response bodies of the API by name, e.g. `Schemas["CourseDetail"]`. */
export type Schemas = components["schemas"];
/** Every endpoint with its parameters, bodies and answers. */
export type Paths = paths;
export type Problem = Schemas["Problem"];
export type ApiClient = Client<paths>;

/** The API answered with an error, or not at all (`status` 0). */
export class ApiError extends Error {
  readonly status: number;
  /** The API's problem document (RFC 9457); absent when something else answered. */
  readonly problem?: Problem;

  constructor(status: number, problem?: Problem, options?: ErrorOptions) {
    super(problem?.detail ?? problem?.title ?? `API error ${status}`, options);
    this.name = "ApiError";
    this.status = status;
    this.problem = problem;
  }

  /** Stable machine-readable code, e.g. `not-found`, `validation`, `plan-required`. */
  get code(): string {
    return this.problem?.code ?? (this.status === 0 ? "unreachable" : "unknown");
  }
}

export function isApiError(error: unknown, ...statuses: number[]): error is ApiError {
  return error instanceof ApiError && (statuses.length === 0 || statuses.includes(error.status));
}

export type ApiClientOptions = {
  /** Origin of core-api, without `/api/v1`. */
  baseUrl: string;
  /** Access token of the signed-in user. */
  token?: string | null;
  /**
   * Interface language (`uz`, `ru`, `en`), sent as `Accept-Language`: problem texts come back in
   * it, and a new profile starts with it (D-19.1).
   */
  locale?: string | null;
  fetch?: (request: Request) => Promise<Response>;
};

/** A page waits this long for the API before it shows an error. */
const TIMEOUT_MS = 15_000;

/** A client for one user (or for public data, without a token). Responses are never cached. */
export function createApiClient({
  baseUrl,
  token,
  locale,
  fetch: send,
}: ApiClientOptions): ApiClient {
  return createClient<paths>({
    baseUrl: baseUrl.replace(/\/$/, ""),
    cache: "no-store",
    headers: {
      accept: "application/json",
      ...(locale ? { "accept-language": locale } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    fetch: send ?? ((request) => fetch(request, { signal: AbortSignal.timeout(TIMEOUT_MS) })),
  });
}

function isProblem(value: unknown): value is Problem {
  return typeof value === "object" && value !== null && "code" in value && "status" in value;
}

export type ApiResult = { data?: unknown; error?: unknown; response: Response };
/** The type of the body of a successful answer. */
export type Body<R> = R extends { data: infer D } ? D : never;

/** The response body, or an {@link ApiError}. */
export async function unwrap<R extends ApiResult>(request: Promise<R>): Promise<Body<R>> {
  let result: R;
  try {
    result = await request;
  } catch (cause) {
    throw new ApiError(0, undefined, { cause });
  }
  if (!result.response.ok) {
    throw new ApiError(result.response.status, isProblem(result.error) ? result.error : undefined);
  }
  return result.data as Body<R>;
}

/** Reads every page of a cursor-paginated list, up to `maxPages`. */
export async function allPages<T>(
  load: (cursor?: string) => Promise<{ items: T[]; nextCursor?: string | null }>,
  maxPages = 20,
): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    const result = await load(cursor);
    items.push(...result.items);
    if (!result.nextCursor) break;
    cursor = result.nextCursor;
  }
  return items;
}
