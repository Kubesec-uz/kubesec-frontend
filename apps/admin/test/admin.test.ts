import { describe, expect, it } from "vitest";
import { activeSection, sidebarItems, signInHref, withQuery } from "../lib/navigation";

describe("sidebar", () => {
  it("has the v2 order with Jonli darslar between Imtihonlar and Maqolalar, then Tarjimalar", () => {
    expect(sidebarItems.map((i) => i.href)).toEqual([
      "/",
      "/users",
      "/courses",
      "/labs",
      "/exams",
      "/live",
      "/content",
      "/translations",
      "/payments",
      "/settings",
    ]);
  });

  it("marks the section of nested pages, and the overview only on /", () => {
    expect(activeSection("/")).toBe("/");
    expect(activeSection("/courses/pod-210")).toBe("/courses");
    expect(activeSection("/exams")).toBe("/exams");
    expect(activeSection("/users-old")).toBeUndefined();
  });
});

describe("addresses", () => {
  it("keeps the way back on the sign-in page", () => {
    expect(signInHref("/")).toBe("/signin");
    expect(signInHref("/users?q=a b")).toBe("/signin?callbackUrl=%2Fusers%3Fq%3Da%20b");
  });

  it("leaves empty values out of a query", () => {
    expect(withQuery("/users", { q: undefined, cursor: null, filter: "" })).toBe("/users");
    expect(withQuery("/users", { q: "a&b", filter: "pro" })).toBe("/users?q=a%26b&filter=pro");
  });
});
