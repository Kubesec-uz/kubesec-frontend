import { errorKeys } from "@kubesec/api-client/result";
import { describe, expect, it } from "vitest";
import uz from "../messages/uz.json";

describe("error messages", () => {
  it("has a text for every error a form can show", () => {
    expect(Object.keys(uz.errors).sort()).toEqual([...errorKeys].sort());
  });
});
