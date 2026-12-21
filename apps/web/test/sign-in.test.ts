import { describe, expect, it } from "vitest";
import { returnPath, signInParams, startHref } from "../lib/sign-in";

const HOST = "kubesec.localhost:8000";

describe("returnPath", () => {
  it("prefers the page that asked for the sign-in", () => {
    expect(returnPath("/learn/k8s/lab/rbac", `http://${HOST}/courses`, HOST)).toBe(
      "/learn/k8s/lab/rbac",
    );
  });

  it("falls back to the page of this site the visitor came from", () => {
    expect(returnPath(undefined, `http://${HOST}/courses/k8s?tab=plan`, HOST)).toBe(
      "/courses/k8s?tab=plan",
    );
  });

  it("opens the dashboard from the landing page, the auth screens and other sites", () => {
    expect(returnPath(undefined, `http://${HOST}/`, HOST)).toBe("/learn");
    expect(returnPath(undefined, `http://${HOST}/login?error=x`, HOST)).toBe("/learn");
    expect(returnPath("/register", null, HOST)).toBe("/learn");
    expect(returnPath(undefined, "https://example.com/courses", HOST)).toBe("/learn");
    expect(returnPath(undefined, "not a url", HOST)).toBe("/learn");
    expect(returnPath(undefined, null, null)).toBe("/learn");
  });

  it("knows the landing page and the auth screens in every language", () => {
    expect(returnPath(undefined, `http://${HOST}/ru`, HOST)).toBe("/learn");
    expect(returnPath("/en/login?callbackUrl=%2F", null, HOST)).toBe("/learn");
    expect(returnPath("/ru/courses/k8s", null, HOST)).toBe("/ru/courses/k8s");
  });

  it("never leaves the site", () => {
    expect(returnPath("https://example.com/x", null, HOST)).toBe("/learn");
    expect(returnPath("//example.com/x", null, HOST)).toBe("/learn");
  });
});

describe("startHref", () => {
  it("carries the mode and the way back", () => {
    expect(startHref("register", "/courses/k8s?tab=plan")).toBe(
      "/auth/start?mode=register&callbackUrl=%2Fcourses%2Fk8s%3Ftab%3Dplan",
    );
    expect(startHref("login")).toBe("/auth/start?mode=login");
  });

  it("carries the page's language for the sign-in page", () => {
    expect(startHref("login", "/ru/learn", "ru")).toBe(
      "/auth/start?mode=login&callbackUrl=%2Fru%2Flearn&locale=ru",
    );
  });
});

describe("signInParams", () => {
  it("asks for the registration page, the provider or an account action", () => {
    expect(signInParams("login")).toEqual({});
    expect(signInParams("register")).toEqual({ prompt: "create" });
    expect(signInParams("github")).toEqual({ kc_idp_hint: "github" });
    expect(signInParams("password")).toEqual({ kc_action: "UPDATE_PASSWORD" });
    expect(signInParams("two-factor")).toEqual({ kc_action: "CONFIGURE_TOTP" });
  });
});
