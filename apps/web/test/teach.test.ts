import type { Schemas } from "@kubesec/api-client";
import { describe, expect, it } from "vitest";
import { assignmentHref, isTargetKind, lessonState, targetBadge } from "../lib/classroom";
import { routes } from "../lib/routes";
import {
  BIO_MAX,
  draftState,
  editedLocale,
  isSource,
  isToolVersion,
  LAB_ID,
  lessonTitle,
  linesOf,
  photoHref,
  stateTone,
  stuckDays,
  TEACHER_SLUG,
  visualEditor,
} from "../lib/teach";

describe("the state of a text for its author", () => {
  it("reads a draft with a reviewer's note as returned", () => {
    expect(draftState({ state: "draft" })).toBe("draft");
    expect(draftState({ state: "draft", reviewNote: "" })).toBe("draft");
    expect(draftState({ state: "draft", reviewNote: "[IZOH]" })).toBe("returned");
    // A note left on a copy that was sent again does not make it returned.
    expect(draftState({ state: "submitted", reviewNote: "[IZOH]" })).toBe("submitted");
    expect(draftState({ state: "published" })).toBe("published");
  });

  it("has a tone for every state", () => {
    expect(Object.keys(stateTone).sort()).toEqual(
      ["draft", "missing", "published", "returned", "submitted", "superseded"].sort(),
    );
  });
});

describe("the addresses' parameters", () => {
  it("takes the days of the stuck students from the list only", () => {
    expect(stuckDays(undefined)).toBe(7);
    expect(stuckDays("3")).toBe(3);
    expect(stuckDays("30")).toBe(30);
    expect(stuckDays("5")).toBe(7);
    expect(stuckDays("999")).toBe(7);
    expect(stuckDays("abc")).toBe(7);
  });

  it("edits Uzbek unless another of the three languages is asked for", () => {
    expect(editedLocale(undefined)).toBe("uz");
    expect(editedLocale("ru")).toBe("ru");
    expect(editedLocale("en")).toBe("en");
    expect(editedLocale("de")).toBe("uz");
  });
});

describe("the editor's small rules", () => {
  it("reads one goal per line", () => {
    expect(linesOf(" [A] \n\n[B]\n  ")).toEqual(["[A]", "[B]"]);
    expect(linesOf("")).toEqual([]);
  });

  it("wants a title and an https address of a source, a name and a version of a tool", () => {
    expect(isSource({ title: "[MANBA]", url: "https://example.test/a" })).toBe(true);
    expect(isSource({ title: "[MANBA]", url: "http://example.test/a" })).toBe(false);
    expect(isSource({ title: " ", url: "https://example.test" })).toBe(false);
    expect(isToolVersion({ tool: "kubectl", version: "1.30" })).toBe(true);
    expect(isToolVersion({ tool: "kubectl", version: " " })).toBe(false);
  });

  it("names a lesson in the page's language, else Uzbek, else any, else by its slug", () => {
    const none = { state: "missing", hasWorkingCopy: false, submitted: false } as const;
    const locales = (titles: Partial<Record<"uz" | "ru" | "en", string>>) =>
      ({
        uz: { ...none, title: titles.uz ?? null },
        ru: { ...none, title: titles.ru ?? null },
        en: { ...none, title: titles.en ?? null },
      }) as Schemas["ContentLocales"];
    const lesson = (titles: Parameters<typeof locales>[0]) => ({
      slug: "dars-1",
      locales: locales(titles),
    });
    expect(lessonTitle(lesson({ uz: "[UZ]", ru: "[RU]" }), "ru")).toEqual({
      title: "[RU]",
      lang: "ru",
    });
    expect(lessonTitle(lesson({ uz: "[UZ]" }), "en")).toEqual({ title: "[UZ]", lang: "uz" });
    expect(lessonTitle(lesson({ en: "[EN]" }), "ru")).toEqual({ title: "[EN]", lang: "en" });
    expect(lessonTitle(lesson({}), "uz")).toEqual({ title: "dars-1", lang: undefined });
  });
});

describe("the teacher's public page", () => {
  it("takes the address the API takes", () => {
    for (const good of ["abc", "aziza-karimova", "a1b", `a${"b".repeat(40)}`]) {
      expect(TEACHER_SLUG.test(good), good).toBe(true);
    }
    for (const bad of ["ab", "-abc", "Abc", "a b", "oʻqituvchi", `a${"b".repeat(41)}`]) {
      expect(TEACHER_SLUG.test(bad), bad).toBe(false);
    }
    expect(BIO_MAX).toBe(1000);
  });

  it("serves the API's photo through this app, and nothing else", () => {
    const id = "00000000-0000-7000-8000-000000000001";
    expect(photoHref(`/api/v1/media/${id}`)).toBe(`/api/media/${id}`);
    expect(photoHref("https://example.test/a.png")).toBeNull();
    expect(photoHref(null)).toBeNull();
    expect(photoHref(undefined)).toBeNull();
  });
});

describe("assignments that name a lab or a quiz", () => {
  it("knows the four kinds of target", () => {
    expect(["lesson", "course", "quiz", "lab"].every(isTargetKind)).toBe(true);
    expect(isTargetKind("essay")).toBe(false);
  });

  it("takes a lab template's id", () => {
    expect(LAB_ID.test("k8s-pod-logs")).toBe(true);
    expect(LAB_ID.test("K8s Pod")).toBe(false);
    expect(LAB_ID.test("")).toBe(false);
  });

  it("gives them their badge and their address", () => {
    expect(targetBadge({ kind: "lab", lessonKind: null })).toEqual({ key: "lab", tone: "blue" });
    expect(targetBadge({ kind: "quiz", lessonKind: "quiz" })).toEqual({
      key: "quiz",
      tone: "warning",
    });
    // A lab of the catalogue belongs to no course.
    expect(
      assignmentHref({ kind: "lab", courseSlug: null, lessonSlug: null, lessonKind: null }),
    ).toBe(routes.play);
  });

  it("says where a lesson stands for one student", () => {
    expect(lessonState({ done: true, lastActivityAt: null })).toBe("done");
    expect(lessonState({ done: false, lastActivityAt: "2026-12-01T09:00:00Z" })).toBe("started");
    expect(lessonState({ done: false })).toBe("notStarted");
  });
});

describe("the place kept for the visual lesson editor", () => {
  it("is empty until the editor is merged", () => {
    expect(visualEditor).toBeNull();
  });
});
