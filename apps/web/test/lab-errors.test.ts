import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LAB_CODE_TEXTS, labActionError, labCodeText, labErrorText } from "../lib/lab-errors";
import uz from "../messages/uz.json";

/** The values of one of the API document's string enums (the codes, as core-api sends them). */
const apiEnum = (schema: string): string[] => {
  const document: unknown = JSON.parse(
    readFileSync(join(__dirname, "../../../packages/api-client/openapi.json"), "utf8"),
  );
  const values: unknown = ["components", "schemas", schema, "enum"].reduce<unknown>(
    (node, part) => (node !== null && typeof node === "object" ? Reflect.get(node, part) : null),
    document,
  );
  if (!Array.isArray(values)) throw new Error(`${schema} is not an enum`);
  return values.map(String);
};

/** The Uzbek text of a key under `lab`. */
const text = (key: string): unknown =>
  key
    .split(".")
    .reduce<unknown>(
      (node, part) => (node !== null && typeof node === "object" ? Reflect.get(node, part) : null),
      uz.lab,
    );

describe("lab error codes (backend D-165)", () => {
  it("has its own Uzbek text for every refusal code", () => {
    const codes = apiEnum("LabProblemCode");
    expect(codes.length).toBeGreaterThan(10);
    const texts = new Set<unknown>();
    for (const code of [...codes, "email-unverified"]) {
      const key = labCodeText(code);
      expect(key, code).not.toBeNull();
      expect(text(key ?? ""), code).toMatch(/\S/);
      texts.add(text(key ?? ""));
    }
    expect(texts.size, "one text per code").toBe(codes.length + 1);
    expect(Object.keys(LAB_CODE_TEXTS).sort()).toEqual([...codes, "email-unverified"].sort());
  });

  it("has its own Uzbek reason for every session error code", () => {
    const codes = apiEnum("LabErrorCode");
    expect(codes).toContain("LAB-RUNTIME");
    const texts = new Set<unknown>();
    for (const code of codes) {
      const key = labErrorText(code);
      expect(key, code).not.toBeNull();
      expect(text(key ?? ""), code).toMatch(/\S/);
      texts.add(text(key ?? ""));
    }
    expect(texts.size, "one reason per code").toBe(codes.length);
    expect(labErrorText("LAB-E1042"), "an unknown code shows the code alone").toBeNull();
    expect(labErrorText(null)).toBeNull();
  });

  it("says the code's reason first, else the action's text for the status", () => {
    expect(labActionError("start", { error: "unavailable", code: "lab-paused" })).toBe(
      "errors.codes.paused",
    );
    expect(labActionError("start", { error: "unavailable", code: "lab-queue-full" })).toBe(
      "errors.codes.queueFull",
    );
    expect(labActionError("start", { error: "forbidden", code: "email-unverified" })).toBe(
      "errors.codes.emailUnverified",
    );
    expect(labActionError("extend", { error: "conflict", code: "lab-no-extensions" })).toBe(
      "errors.codes.noExtensions",
    );
    expect(labActionError("check", { error: "rateLimited", code: "lab-check-rate-limit" })).toBe(
      "errors.codes.checkRateLimit",
    );
    // A code this build does not know (an older app, a newer API): the status decides.
    expect(labActionError("start", { error: "unavailable", code: "unavailable" })).toBe(
      "errors.start.unavailable",
    );
    expect(labActionError("check", { error: "conflict", code: "lab-new-reason" })).toBe(
      "errors.check.conflict",
    );
    expect(labActionError("stop", { error: "internal" })).toBe("errors.stop.other");
  });
});
