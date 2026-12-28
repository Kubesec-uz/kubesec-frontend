import { createServer, get } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { acceptMalformedAddresses, decodableAddress, MALFORMED } from "../src/malformed-address";

const LANGUAGES = ["uz", "ru", "en"];

describe("decodableAddress", () => {
  it("leaves every address that decodes as it is", () => {
    for (const address of ["/", "/uz", "/uz/join/AB%20CD?x=1", "/verify/%D0%B0", "/a%2Fb", "/%25"])
      expect(decodableAddress(address, LANGUAGES)).toBe(address);
  });

  it("leaves a broken escape in the query to the page", () => {
    expect(decodableAddress("/uz?q=%E0%A4%A", LANGUAGES)).toBe("/uz?q=%E0%A4%A");
  });

  it("sends a broken path to the unknown address of its language", () => {
    expect(decodableAddress("/ru/%E0%A4%A", LANGUAGES)).toBe(`/ru${MALFORMED}`);
    expect(decodableAddress("/uz/courses/%?x=1", LANGUAGES)).toBe(`/uz${MALFORMED}`);
    for (const address of ["/%E0%A4%A", "/%", "/users/%zz", "/api/%E0", "/_next/static/%E0.js"])
      expect(decodableAddress(address, LANGUAGES)).toBe(`/uz${MALFORMED}`);
    expect(decodableAddress("/uz/%E0%A4%A")).toBe(MALFORMED);
  });
});

describe("acceptMalformedAddresses", () => {
  const server = createServer((request, response) => response.end(request.url));
  beforeAll(async () => {
    acceptMalformedAddresses(LANGUAGES);
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  });
  afterAll(() => void server.close());

  it("reaches a server that was made before it", async () => {
    const seen = (path: string) =>
      new Promise<string>((resolve, reject) => {
        const { port } = server.address() as AddressInfo;
        get({ host: "127.0.0.1", port, path }, (response) => {
          let body = "";
          response.on("data", (chunk) => (body += String(chunk))).on("end", () => resolve(body));
        }).on("error", reject);
      });
    expect(await seen("/uz/%E0%A4%A")).toBe(`/uz${MALFORMED}`);
    expect(await seen("/uz/courses?a=%D0%B0")).toBe("/uz/courses?a=%D0%B0");
  });
});
