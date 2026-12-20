import { describe, expect, it } from "vitest";
import { normalizeTag } from "../lib/community";

describe("forum tags", () => {
  it("are stored as core-api keeps them", () => {
    expect(normalizeTag("#CKS")).toBe("cks");
    expect(normalizeTag(" supply-chain ")).toBe("supply-chain");
    expect(normalizeTag("k")).toBeNull();
    expect(normalizeTag("bad tag")).toBeNull();
    expect(normalizeTag("x".repeat(31))).toBeNull();
  });
});
