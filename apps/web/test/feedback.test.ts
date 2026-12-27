import { describe, expect, it } from "vitest";
import {
  feedbackPage,
  offersFeedback,
  SCREENSHOT_MAX_BYTES,
  screenshotProblem,
} from "../lib/feedback";

describe("the page a message is about", () => {
  it("is the path, without the code of a class or a certificate", () => {
    expect(feedbackPage("/uz/courses/pod")).toBe("/uz/courses/pod");
    expect(feedbackPage("/uz")).toBe("/uz");
    expect(feedbackPage("/ru/join/ABCD-1234")).toBe("/ru/join/…");
    expect(feedbackPage("/verify/KS-1/x")).toBe("/verify/…");
    // The e-mail confirmation page has no code in its path.
    expect(feedbackPage("/uz/verify")).toBe("/uz/verify");
  });
});

describe("the button", () => {
  it.each([
    "/uz/learn/k8s/lab/pss-fix",
    "/uz/learn/k8s/video-dars",
    "/uz/learn/k8s/exam",
    "/uz/learn/k8s/exam/",
    "/en/play/sessions/1",
    "/uz/live/1",
    "/uz/live/1/studio",
    "/uz/live/studio",
    "/ru/visual/tarmoq",
    "/uz/teach/content/lessons/1",
    "/uz/teach/content/visual/new",
  ])("is not on %s", (path) => expect(offersFeedback(path)).toBe(false));

  it.each([
    "/uz",
    "/",
    "/uz/learn",
    "/uz/learn/k8s",
    "/uz/learn/k8s/exam/result",
    "/uz/play",
    "/uz/play/free",
    "/uz/live",
    "/uz/courses/k8s",
    "/uz/teach/content",
    "/uz/no/such/page",
  ])("is on %s", (path) => expect(offersFeedback(path)).toBe(true));
});

it("takes the images core-api takes, up to 2 MiB", () => {
  const file = (type: string, size = 1) => screenshotProblem({ type, size });
  expect(file("image/png", SCREENSHOT_MAX_BYTES)).toBeNull();
  expect(file("image/webp")).toBeNull();
  expect(file("image/png", SCREENSHOT_MAX_BYTES + 1)).toBe("tooLarge");
  expect(file("image/svg+xml")).toBe("wrongType");
  expect(file("")).toBe("wrongType");
});
