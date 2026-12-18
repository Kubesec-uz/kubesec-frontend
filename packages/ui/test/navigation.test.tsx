import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The bar follows the URL the app renders; the test moves it by hand.
const url = { pathname: "/learn", search: "" };
vi.mock("next/navigation", () => ({
  usePathname: () => url.pathname,
  useSearchParams: () => new URLSearchParams(url.search),
}));

const { NotificationItem, ReadingProgress, RouteProgress, startRouteProgress } =
  await import("../src");

function setReducedMotion(reduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes("reduce"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
}

const bar = (container: HTMLElement) => container.querySelector<HTMLElement>(".route-progress")!;

describe("RouteProgress", () => {
  beforeEach(() => {
    url.pathname = "/learn";
    url.search = "";
    window.history.replaceState(null, "", "/learn");
    setReducedMotion(false);
  });
  afterEach(() => vi.restoreAllMocks());

  it("is hidden from screen readers and idle until a navigation starts", () => {
    const { container } = render(<RouteProgress />);
    expect(bar(container)).toHaveAttribute("aria-hidden", "true");
    expect(bar(container)).toHaveAttribute("data-state", "idle");
  });

  it("loads while the router moves, then fills and fades the new page in", () => {
    const animate = vi.fn();
    const { container, rerender } = render(
      <>
        <RouteProgress />
        <main />
      </>,
    );
    container.querySelector("main")!.animate = animate;

    act(() => startRouteProgress("/courses"));
    expect(bar(container)).toHaveAttribute("data-state", "loading");

    url.pathname = "/courses";
    rerender(
      <>
        <RouteProgress />
        <main />
      </>,
    );
    expect(bar(container)).toHaveAttribute("data-state", "done");
    expect(animate).toHaveBeenCalledWith(
      [{ opacity: 0 }, { opacity: 1 }],
      expect.objectContaining({ duration: 200 }),
    );
  });

  it("shows nothing for a move within the page or to another site", () => {
    const { container } = render(<RouteProgress />);
    act(() => startRouteProgress("/learn#faol"));
    act(() => startRouteProgress("https://example.org/learn"));
    expect(bar(container)).toHaveAttribute("data-state", "idle");
  });

  it("finishes on a new query without fading the page (filters, tabs)", () => {
    const animate = vi.fn();
    const { container, rerender } = render(
      <>
        <RouteProgress />
        <main />
      </>,
    );
    container.querySelector("main")!.animate = animate;
    act(() => startRouteProgress("/learn?month=2026-11"));
    url.search = "month=2026-11";
    rerender(
      <>
        <RouteProgress />
        <main />
      </>,
    );
    expect(bar(container)).toHaveAttribute("data-state", "done");
    expect(animate).not.toHaveBeenCalled();
  });

  it("reduced motion: the bar still shows, the page does not fade", () => {
    setReducedMotion(true);
    const animate = vi.fn();
    const { container, rerender } = render(
      <>
        <RouteProgress />
        <main />
      </>,
    );
    container.querySelector("main")!.animate = animate;
    act(() => startRouteProgress("/courses"));
    url.pathname = "/courses";
    rerender(
      <>
        <RouteProgress />
        <main />
      </>,
    );
    expect(bar(container)).toHaveAttribute("data-state", "done");
    expect(animate).not.toHaveBeenCalled();
  });
});

describe("NotificationItem", () => {
  it("fades the dot and the row to their read colours instead of jumping", () => {
    const { container, rerender } = render(
      <ul>
        <NotificationItem
          title="Sertifikat"
          description="Tayyor"
          date="Bugun"
          unread
          unreadLabel="Oʻqilmagan"
        />
      </ul>,
    );
    const row = container.querySelector("li")!;
    const dot = row.firstElementChild!;
    expect(row).toHaveClass("bg-accent-soft", "transition-colors", "duration-slow");
    expect(dot).toHaveClass("bg-accent", "transition-colors");
    rerender(
      <ul>
        <NotificationItem title="Sertifikat" description="Tayyor" date="Bugun" />
      </ul>,
    );
    expect(row).toHaveClass("bg-transparent");
    expect(dot).toHaveClass("bg-line-stronger");
  });
});

describe("ReadingProgress", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("fills with the reader's way through the element it sits in, and is decorative", () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => frames.push(run));
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(window, "innerHeight", "get").mockReturnValue(800);
    // An article 2800px tall: 2000px to scroll before its end is in view.
    let top = 100;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      () => ({ top, height: 2800 }) as DOMRect,
    );
    const { container } = render(
      <article>
        <ReadingProgress />
        <p>Matn</p>
      </article>,
    );
    const bar = container.querySelector<HTMLElement>("[aria-hidden]")!;
    expect(bar.style.transform).toBe("scaleX(0)");
    for (const [at, expected] of [
      [-500, "scaleX(0.25)"],
      [-2000, "scaleX(1)"],
      [-2600, "scaleX(1)"],
    ] as const) {
      top = at;
      act(() => {
        window.dispatchEvent(new Event("scroll"));
        window.dispatchEvent(new Event("scroll"));
        for (const run of frames.splice(0)) run(0);
      });
      expect(bar.style.transform).toBe(expected);
    }
  });
});
