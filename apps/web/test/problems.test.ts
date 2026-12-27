import { describe, expect, it } from "vitest";
import { PROBLEM_TEXTS, problemMessage } from "../lib/problems";
import uz from "../messages/uz.json";

/** Every code of the backend's `platform::error::ApiError::code`, the ones each module sends. */
const PLATFORM_CODES = [
  "bad-request",
  "unauthorized",
  "forbidden",
  "account-blocked",
  "invite-only",
  "email-unverified",
  "not-found",
  "gone",
  "conflict",
  "validation",
  "unprocessable",
  "plan-required",
  "rate-limited",
  "not-implemented",
  "unavailable",
  "internal",
];

describe("problem texts", () => {
  it("has an Uzbek text for every code each module sends", () => {
    for (const code of [...PLATFORM_CODES, "unreachable"]) {
      const message = problemMessage({ error: "internal", code, detail: "English detail" });
      expect(message, code).toHaveProperty("errors");
      const key = "errors" in message ? message.errors : "";
      expect(uz.errors[key as keyof typeof uz.errors], code).toMatch(/\S/);
    }
    expect(Object.keys(PROBLEM_TEXTS).sort()).toEqual([...PLATFORM_CODES, "unreachable"].sort());
  });

  it("keeps the labs' own texts for their codes", () => {
    expect(problemMessage({ error: "unavailable", code: "lab-paused" })).toEqual({
      lab: "errors.codes.paused",
    });
    // A code both have: forms say the general text, the lab screens their own (labActionError).
    expect(problemMessage({ error: "forbidden", code: "email-unverified" })).toEqual({
      errors: "emailUnverified",
    });
  });

  it("shows the API's detail for a code this build does not know, else the status's text", () => {
    expect(
      problemMessage({ error: "conflict", code: "class-archived", detail: " Sinf arxivlangan. " }),
    ).toEqual({ detail: "Sinf arxivlangan." });
    expect(problemMessage({ error: "conflict", code: "class-archived", detail: " " })).toEqual({
      errors: "conflict",
    });
    expect(problemMessage({ error: "rateLimited" })).toEqual({ errors: "rateLimited" });
  });
});
