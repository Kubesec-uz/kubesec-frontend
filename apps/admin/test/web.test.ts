import { afterEach, describe, expect, it, vi } from "vitest";
import { webUrl } from "../lib/web";

describe("webUrl (D-18.1)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("joins KUBESEC_WEB_URL, read when called, and the path", () => {
    vi.stubEnv("KUBESEC_WEB_URL", "http://kubesec.localhost:8000");
    expect(webUrl("/courses/kubernetes-asoslari")).toBe(
      "http://kubesec.localhost:8000/courses/kubernetes-asoslari",
    );
    vi.stubEnv("KUBESEC_WEB_URL", "https://kubesec.uz/");
    expect(webUrl("/exams/cka")).toBe("https://kubesec.uz/exams/cka");
  });

  it("is null without an address, so no link is shown", () => {
    vi.stubEnv("KUBESEC_WEB_URL", "");
    expect(webUrl("/courses/x")).toBeNull();
  });
});
