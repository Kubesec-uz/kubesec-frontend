import { errorKeys } from "@kubesec/api-client/result";
import { describe, expect, it } from "vitest";
import { PROBLEM_TEXTS } from "../lib/problems";
import uz from "../messages/uz.json";

describe("error messages", () => {
  it("has a text for every error a form can show, and no other", () => {
    const used = new Set<string>([...errorKeys, ...Object.values(PROBLEM_TEXTS)]);
    expect(Object.keys(uz.errors).sort()).toEqual([...used].sort());
  });
});
