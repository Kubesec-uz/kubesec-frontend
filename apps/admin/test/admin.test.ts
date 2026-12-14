import { describe, expect, it } from "vitest";
import { realmRoles, safeRedirect } from "../lib/auth-utils";
import { activeSection, sidebarItems } from "../lib/navigation";

const jwt = (payload: unknown) =>
  `x.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.y`;

describe("sidebar", () => {
  it("has the v2 order with Jonli darslar between Imtihonlar and Maqolalar", () => {
    expect(sidebarItems.map((i) => i.href)).toEqual([
      "/",
      "/users",
      "/courses",
      "/labs",
      "/exams",
      "/live",
      "/content",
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

describe("auth helpers", () => {
  it("reads Keycloak realm roles from the access token", () => {
    expect(realmRoles(jwt({ realm_access: { roles: ["kubesec-admin", 3] } }))).toEqual([
      "kubesec-admin",
    ]);
    expect(realmRoles(jwt({}))).toEqual([]);
    expect(realmRoles("not-a-token")).toEqual([]);
  });

  it("returns only to same-app paths after sign-in", () => {
    expect(safeRedirect("/users?x=1")).toBe("/users?x=1");
    expect(safeRedirect("//evil.example")).toBe("/");
    expect(safeRedirect("/\\evil.example")).toBe("/");
    expect(safeRedirect("https://evil.example")).toBe("/");
    expect(safeRedirect(null)).toBe("/");
  });
});
