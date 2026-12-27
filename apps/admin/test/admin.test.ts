import { describe, expect, it } from "vitest";
import { activeSection, sidebarItems, signInHref, withQuery } from "../lib/navigation";

describe("sidebar", () => {
  it("has the v2 order with CTF and Jonli darslar between Imtihonlar and Maqolalar, then Sahifalar, Darsliklar, Koʻrib chiqish, Vizual darslar and Tarjimalar, and Fikrlar after Toʻlovlar", () => {
    expect(sidebarItems.map((i) => i.href)).toEqual([
      "/",
      "/users",
      "/courses",
      "/labs",
      "/exams",
      "/ctf",
      "/live",
      "/content",
      "/content/pages",
      "/content/docs",
      "/content/review",
      "/content/visual",
      "/translations",
      "/payments",
      "/feedback",
      "/settings",
    ]);
  });

  it("marks the section of nested pages, and the overview only on /", () => {
    expect(activeSection("/")).toBe("/");
    expect(activeSection("/courses/pod-210")).toBe("/courses");
    expect(activeSection("/exams")).toBe("/exams");
    expect(activeSection("/ctf/events/1/monitor")).toBe("/ctf");
    expect(activeSection("/users-old")).toBeUndefined();
    // A section inside another: the longer one wins.
    expect(activeSection("/content")).toBe("/content");
    expect(activeSection("/content/pages")).toBe("/content/pages");
    expect(activeSection("/content/docs/1")).toBe("/content/docs");
    expect(activeSection("/content/review")).toBe("/content/review");
    expect(activeSection("/content/pages/about/ru")).toBe("/content/pages");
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
