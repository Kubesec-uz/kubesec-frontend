import { describe, expect, it } from "vitest";
import { cn } from "../src/lib/cn";

describe("cn (tailwind-merge with the KubeSec theme)", () => {
  it("keeps a font size and a colour together", () => {
    expect(cn("text-15 text-fg")).toBe("text-15 text-fg");
    expect(cn("text-fg text-15")).toBe("text-fg text-15");
  });

  it("treats text-base as a colour, not Tailwind's base font size", () => {
    expect(cn("text-base text-14")).toBe("text-base text-14");
    expect(cn("text-base tracking-3 text-15")).toBe("text-base tracking-3 text-15");
  });

  it("still resolves real conflicts", () => {
    expect(cn("text-14 text-16")).toBe("text-16");
    expect(cn("text-body text-fg")).toBe("text-fg");
    expect(cn("rounded-pill rounded-input")).toBe("rounded-input");
    expect(cn("tracking-3 tracking-8")).toBe("tracking-8");
    expect(cn("px-4 px-[21px]")).toBe("px-[21px]");
  });

  it("reads arbitrary lengths as font sizes, not colours", () => {
    expect(cn("text-body text-[13.5px]")).toBe("text-body text-[13.5px]");
    expect(cn("text-14 text-[13.5px]")).toBe("text-[13.5px]");
  });

  it("keeps font family and weight apart", () => {
    expect(cn("font-heading font-bold")).toBe("font-heading font-bold");
  });
});
