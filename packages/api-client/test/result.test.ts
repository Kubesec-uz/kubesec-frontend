import { describe, expect, it } from "vitest";
import { ApiError } from "../src/index";
import { actionFailure } from "../src/result";

const problem = (code: string) => ({ type: "about:blank", title: code, status: 422, code });

describe("actionFailure", () => {
  it("maps the API's codes to message keys", () => {
    expect(actionFailure(new ApiError(429, problem("rate-limited"))).error).toBe("rateLimited");
    expect(actionFailure(new ApiError(402, problem("plan-required"))).error).toBe("planRequired");
    expect(actionFailure(new ApiError(0)).error).toBe("unavailable");
    expect(actionFailure(new ApiError(500, problem("internal"))).error).toBe("internal");
    expect(actionFailure(new ApiError(502)).error).toBe("internal");
  });

  it("falls back on the HTTP status for codes it does not know", () => {
    const failure = actionFailure(new ApiError(409, problem("lab-session-live")));
    expect(failure).toMatchObject({ error: "conflict", code: "lab-session-live" });
    expect(actionFailure(new ApiError(503, problem("labs-paused"))).error).toBe("unavailable");
    expect(actionFailure(new ApiError(403, problem("email-unverified"))).error).toBe("forbidden");
  });

  it("keeps the explanation and the invalid fields", () => {
    const errors = [{ field: "email", code: "invalid", message: "not an e-mail" }];
    const error = new ApiError(422, { ...problem("validation"), detail: "check it", errors });
    expect(actionFailure(error)).toEqual({
      ok: false,
      error: "validation",
      code: "validation",
      detail: "check it",
      fields: ["email"],
    });
  });

  it("does not hide other errors", () => {
    expect(() => actionFailure(new TypeError("bug"))).toThrow("bug");
  });
});
