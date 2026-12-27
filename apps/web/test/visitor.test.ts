import { describe, expect, it } from "vitest";
import { visitorHeaders } from "../lib/visitor";

const SECRET = "0123456789abcdef0123456789abcdef";
const from = (value?: string) =>
  new Headers(value === undefined ? {} : { "x-forwarded-for": value });

describe("visitorHeaders", () => {
  it("names the address our proxy wrote, not the ones the visitor sent", () => {
    expect(visitorHeaders(from("203.0.113.9"), SECRET)).toEqual({
      "x-kubesec-visitor": "203.0.113.9",
      "x-kubesec-web-secret": SECRET,
    });
    expect(visitorHeaders(from("10.0.0.1, 198.51.100.7 , 2001:db8::1"), SECRET)).toMatchObject({
      "x-kubesec-visitor": "2001:db8::1",
    });
  });

  it("says nothing without an address or without the secret", () => {
    for (const value of [undefined, "", "unknown", "203.0.113.9, ", "203.0.113.9:1234"]) {
      expect(visitorHeaders(from(value), SECRET), value).toEqual({});
    }
    expect(visitorHeaders(from("203.0.113.9"), "")).toEqual({});
  });
});
