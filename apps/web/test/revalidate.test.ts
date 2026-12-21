import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));

import { revalidateLocalized } from "../lib/revalidate";

describe("revalidateLocalized", () => {
  beforeEach(() => revalidatePath.mockClear());

  it("revalidates the page under every language prefix", () => {
    revalidateLocalized("/play/servers");
    expect(revalidatePath.mock.calls).toEqual([
      ["/uz/play/servers", undefined],
      ["/ru/play/servers", undefined],
      ["/en/play/servers", undefined],
    ]);
  });

  it("keeps the type and maps the root to each language's root", () => {
    revalidateLocalized("/", "layout");
    expect(revalidatePath.mock.calls).toEqual([
      ["/uz", "layout"],
      ["/ru", "layout"],
      ["/en", "layout"],
    ]);
  });
});
