import { describe, expect, it } from "vitest";
import { activeSection, routes } from "../lib/navigation";
import { isTemplateId } from "../lib/params";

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
