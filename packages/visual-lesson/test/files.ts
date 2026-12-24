import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "js-yaml";
import type { VisualData } from "../src/types.ts";

const root = join(import.meta.dirname, "../../..");

/** The lessons as files: the one in kubesec-backend (a copy) and the three drafts of step 21. */
export const FILES = {
  "network-policy": join(import.meta.dirname, "fixtures/network-policy.yaml"),
  "rbac-who-can-do-what": join(root, "content-drafts/visual/rbac-who-can-do-what.yaml"),
  "service-to-pod-traffic": join(root, "content-drafts/visual/service-to-pod-traffic.yaml"),
  "pod-security-admission": join(root, "content-drafts/visual/pod-security-admission.yaml"),
} as const;

export type LessonFile = { slug: string; data: VisualData };

export const readLesson = (name: keyof typeof FILES): LessonFile =>
  load(readFileSync(FILES[name], "utf8")) as LessonFile;

export const readText = (name: keyof typeof FILES) => readFileSync(FILES[name], "utf8");
