import { describe, expect, it } from "vitest";
import { codeText } from "../lib/lab-errors";
import { activeSection, routes } from "../lib/navigation";
import { isTemplateId } from "../lib/params";
import uz from "../messages/uz.json";

describe("lab templates", () => {
  it("takes the ids of the template schema only", () => {
    expect(isTemplateId("pss-fix-privileged")).toBe(true);
    expect(isTemplateId("lab2")).toBe(true);
    for (const id of ["ab", "Bad", "-lead", "trail-", "two--dashes", "a b", "x".repeat(65)])
      expect(isTemplateId(id), id).toBe(false);
  });

  it("links a version and keeps /labs marked in the sidebar", () => {
    expect(routes.labTemplate("netpol-default-deny")).toBe("/labs/templates/netpol-default-deny");
    expect(routes.labTemplate("netpol-default-deny", 2)).toBe(
      "/labs/templates/netpol-default-deny?version=2",
    );
    expect(activeSection(routes.newLabTemplate)).toBe("/labs");
    expect(activeSection(routes.labSessions)).toBe("/labs");
  });
});

describe("lab refusals (backend D-165)", () => {
  it("has its own Uzbek text for each code an administrator meets", () => {
    const codes = [
      "lab-template-exists",
      "lab-template-transition",
      "lab-active-exists",
      "lab-queue-full",
      "lab-paused",
    ];
    const texts = codes.map((code) => {
      const key = codeText(code);
      expect(key, code).not.toBeNull();
      return Reflect.get(uz.errors.codes, key?.replace("codes.", "") ?? "");
    });
    for (const [i, value] of texts.entries()) expect(value, codes[i]).toMatch(/\S/);
    expect(new Set(texts).size).toBe(codes.length);
  });

  it("leaves other codes to their status", () => {
    expect(codeText("conflict")).toBeNull();
    expect(codeText("lab-check-running")).toBeNull();
    expect(codeText(undefined)).toBeNull();
  });
});
