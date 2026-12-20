import { describe, expect, it } from "vitest";
import { codeParam, isCode, isSlug, isUuid, slugParam, uuidParam } from "../lib/params";

/** next/navigation's notFound() throws an error whose digest names the 404 fallback. */
const notFound = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    return String((error as { digest?: string }).digest).includes("404");
  }
  return false;
};

describe("route parameters", () => {
  it("takes ids, slugs and codes the API can name", () => {
    expect(isUuid("01a29229-a762-7568-9d49-143398f76e8f")).toBe(true);
    expect(isUuid("01A29229-A762-7568-9D49-143398F76E8F")).toBe(true);
    expect(isSlug("namuna-kurs-1")).toBe(true);
    expect(isSlug("lab-01")).toBe(true);
    expect(isCode("J26WS879")).toBe(true);
    expect(isCode("KS-ABCD-EFGH-JKLM")).toBe(true);
    expect(uuidParam("01a29229-a762-7568-9d49-143398f76e8f")).toBe(
      "01a29229-a762-7568-9d49-143398f76e8f",
    );
    expect(slugParam("pod-security-standards")).toBe("pod-security-standards");
    expect(codeParam("J26W%20S879")).toBe("J26WS879");
  });

  it("sends everything else to the not-found page", () => {
    for (const id of ["studio", "not-a-uuid", "01a29229-a762-7568-9d49-143398f76e8", ""]) {
      expect(
        notFound(() => uuidParam(id)),
        id,
      ).toBe(true);
    }
    for (const slug of ["Kurs", "a--b", "-a", "a-", "a_b", "kurs%20bir", "a".repeat(121), ""]) {
      expect(
        notFound(() => slugParam(slug)),
        slug,
      ).toBe(true);
    }
    for (const code of ["%E0%A4%A", "<script>", "a/b", "x".repeat(65), ""]) {
      expect(
        notFound(() => codeParam(code)),
        code,
      ).toBe(true);
    }
  });
});
