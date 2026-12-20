import { describe, expect, it } from "vitest";
import {
  communityHref,
  isDecodable,
  isProtected,
  learnItemHref,
  loginHref,
  routes,
} from "../lib/routes";

describe("routes", () => {
  it("asks for a sign-in on cabinet screens only", () => {
    for (const path of [
      "/learn",
      "/learn/kurs/dars",
      "/settings/payments",
      "/checkout/1",
      "/ctf",
      "/classes",
      "/classes/1",
      "/join/ABCD2345",
      "/live/1/studio",
      "/live/studio",
    ])
      expect(isProtected(path)).toBe(true);
    for (const path of [
      "/",
      "/courses",
      "/learners",
      "/login",
      "/verify/KS-1",
      "/pricing",
      "/live",
      "/live/1",
      "/joined",
      "/community",
      "/community/threads/1",
    ])
      expect(isProtected(path)).toBe(false);
  });

  it("gives every community tab, forum filter and forum page an address", () => {
    expect(communityHref("events")).toBe("/community");
    expect(communityHref("ctf", { tag: "cks" })).toBe("/community?tab=ctf");
    expect(communityHref("forum")).toBe("/community?tab=forum");
    expect(communityHref("forum", { tag: "supply-chain", cursor: "a b" })).toBe(
      "/community?tab=forum&tag=supply-chain&cursor=a+b",
    );
    expect(routes.thread("1")).toBe("/community/threads/1");
  });

  it("keeps the way back, query included", () => {
    const href = loginHref("/courses/kurs?x=1&y=2");
    expect(new URL(href, "http://localhost").searchParams.get("callbackUrl")).toBe(
      "/courses/kurs?x=1&y=2",
    );
  });

  it("opens labs on their own screen and everything else as a lesson", () => {
    expect(learnItemHref("kurs", { slug: "lab-01", kind: "lab" })).toBe("/learn/kurs/lab/lab-01");
    expect(learnItemHref("kurs", { slug: "test", kind: "quiz" })).toBe("/learn/kurs/test");
    expect(routes.verifyCertificate("KS/1")).toBe("/verify/KS%2F1");
  });
});

describe("paths the proxy lets through", () => {
  it("decodes escapes, and finds a broken one", () => {
    expect(isDecodable("/live/studio")).toBe(true);
    expect(isDecodable("/join/AB%20CD")).toBe(true);
    expect(isDecodable("/verify/%D0%B0")).toBe(true);
    expect(isDecodable("/join/%E0%A4%A")).toBe(false);
    expect(isDecodable("/courses/%")).toBe(false);
  });
});
