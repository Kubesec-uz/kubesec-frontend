import { Server } from "node:http";

/**
 * Addresses whose percent escapes do not decode ("/uz/%E0%A4%A") are pages that do not exist. Next.js
 * throws on them in several places, some before proxy.ts runs, and answers 500. So they get another
 * address before Next.js sees the request; every route, file and handler is covered (D-19.101).
 */

/** Where such a request goes: web has no such page, and admin's answers 404 without the panel. */
export const MALFORMED = "/malformed-address";

/**
 * The request's address as Next.js may see it. `languages`: the first segments of an app that has
 * its pages under them, the default one first.
 */
export function decodableAddress(address: string, languages: readonly string[] = []): string {
  const path = address.split(/[?#]/, 1)[0]!;
  try {
    decodeURIComponent(path);
    return address;
  } catch {
    const first = path.split("/", 2)[1]!;
    const language = languages.includes(first) ? first : languages[0];
    return language ? `/${language}${MALFORMED}` : MALFORMED;
  }
}

/** Puts it before every HTTP server of this process. Called once, by instrumentation.ts. */
export function acceptMalformedAddresses(languages?: readonly string[]): void {
  // A method that takes its `this` along, whose arguments are the event's own.

  const emit = Server.prototype.emit;
  Server.prototype.emit = function (this: Server, event: string | symbol, ...args: unknown[]) {
    if (event === "request") {
      const request = args[0] as { url?: string };
      if (request.url) request.url = decodableAddress(request.url, languages);
    }
    return Reflect.apply(emit, this, [event, ...args]) as boolean;
  };
}
