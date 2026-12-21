import { act, render, screen, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ActivityHeatmap,
  Confetti,
  CountUp,
  createFlip,
  formatCount,
  LessonListItem,
  Presence,
  ProgressBar,
  ProgressRing,
  Reveal,
  SkeletonGroup,
  Stagger,
  TypeLines,
  useBecameTrue,
} from "../src";

/** Puts every element's top edge `top` px from the top of an 800px window. */
function placeAt(top: number) {
  vi.spyOn(window, "innerHeight", "get").mockReturnValue(800);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    top,
    bottom: top + 100,
    left: 0,
    right: 100,
    width: 100,
    height: 100,
    x: 0,
    y: top,
    toJSON: () => ({}),
  });
}

/**
 * A controllable IntersectionObserver: `show()` reports every watched element as visible.
 * observe.ts creates its observers once per module, so every fake shares one set of watched
 * elements: an observer made in an earlier test still reports to this one.
 */
const watched = new Set<{ cb: IntersectionObserverCallback; el: Element }>();

function fakeObserver() {
  class FakeObserver {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(el: Element) {
      watched.add({ cb: this.cb, el });
    }
    unobserve(el: Element) {
      for (const w of watched) if (w.el === el) watched.delete(w);
    }
    disconnect() {}
  }
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  return {
    show() {
      for (const { cb, el } of [...watched])
        cb([{ isIntersecting: true, target: el } as IntersectionObserverEntry], {} as never);
    },
  };
}

function reducedMotion(on: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: on && query.includes("reduce"),
    addEventListener() {},
    removeEventListener() {},
  }));
}

afterEach(() => {
  watched.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Reveal", () => {
  it("leaves content that is on screen alone", () => {
    placeAt(100);
    render(<Reveal>Sarlavha</Reveal>);
    expect(screen.getByText("Sarlavha")).not.toHaveAttribute("data-reveal");
  });

  it("hides content below the window until it scrolls in", () => {
    placeAt(1200);
    const io = fakeObserver();
    render(<Reveal>Pastdagi bo‘lim</Reveal>);
    const el = screen.getByText("Pastdagi bo‘lim");
    expect(el).toHaveAttribute("data-reveal", "wait");
    act(() => io.show());
    expect(el).toHaveAttribute("data-reveal", "run");
  });

  it("never hides anything with reduced motion", () => {
    placeAt(1200);
    reducedMotion(true);
    render(<Reveal>Pastdagi bo‘lim</Reveal>);
    expect(screen.getByText("Pastdagi bo‘lim")).not.toHaveAttribute("data-reveal");
  });
});

describe("Stagger", () => {
  it("marks its children for the CSS entrance without JavaScript", () => {
    render(
      <Stagger data-testid="group">
        <span>a</span>
        <span>b</span>
      </Stagger>,
    );
    expect(screen.getByTestId("group")).toHaveAttribute("data-stagger", "mount");
  });

  it('when="view": on screen, plays with the page like mount', () => {
    placeAt(100);
    render(
      <Stagger when="view" data-testid="group">
        <span>a</span>
      </Stagger>,
    );
    const group = screen.getByTestId("group");
    expect(group).toHaveAttribute("data-stagger", "mount");
    expect(group).not.toHaveAttribute("data-run");
  });

  it('when="view": below the window, plays when it scrolls in', () => {
    placeAt(1200);
    const io = fakeObserver();
    render(
      <Stagger when="view" asChild delay={100}>
        <ol data-testid="group">
          <li>a</li>
        </ol>
      </Stagger>,
    );
    const group = screen.getByTestId("group");
    expect(group).toHaveAttribute("data-stagger", "mount");
    expect(group.style.getPropertyValue("--ks-delay")).toBe("100ms");
    act(() => io.show());
    expect(group).toHaveAttribute("data-run", "run");
  });
});

describe("CountUp", () => {
  it("formats like formatNumber, with a decimal comma", () => {
    expect(formatCount(12400)).toBe("12 400");
    expect(formatCount(4.8, 1)).toBe("4,8");
    expect(formatCount(-1500)).toBe("−1 500");
  });

  it("formats in the page's language when given its Intl tag", () => {
    expect(formatCount(12400, 0, "en-GB")).toBe("12,400");
    expect(formatCount(4.8, 1, "en-GB")).toBe("4.8");
    expect(formatCount(12400, 0, "ru-RU")).toBe(new Intl.NumberFormat("ru-RU").format(12400));
    expect(formatCount(4.8, 1, "ru-RU")).toBe("4,8");
  });

  it("keeps the server's final value when the number was on screen at load (hydration)", async () => {
    placeAt(100);
    const node = <CountUp value={12400} suffix=" ta" />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(node);
    document.body.append(container);
    await act(async () => {
      hydrateRoot(container, node);
    });
    expect(container).toHaveTextContent("12 400 ta");
    container.remove();
  });

  it("counts from 0 when it appears after a client-side navigation", () => {
    placeAt(100);
    render(<CountUp value={12400} suffix=" ta" />);
    expect(screen.getByText(/ ta$/).textContent).not.toBe("12 400 ta");
  });

  it("counts a growing total from where it was (points before and after a lesson)", () => {
    placeAt(100);
    render(<CountUp from={640} value={750} suffix=" KUBE" />);
    // New on screen: it starts from the old total before its first paint.
    expect(screen.getByText(/ KUBE$/)).toHaveTextContent("640 KUBE");
  });

  it("shows a new value of a number that has counted (a module ring after a lesson)", async () => {
    // From the server, below the window; it counts when seen, then its value changes on screen.
    placeAt(1200);
    const io = fakeObserver();
    const container = document.createElement("div");
    container.innerHTML = renderToString(<CountUp value={75} suffix="%" />);
    document.body.append(container);
    const root = await act(async () => hydrateRoot(container, <CountUp value={75} suffix="%" />));
    act(() => io.show());
    placeAt(100);
    await act(async () => root.render(<CountUp value={100} suffix="%" />));
    expect(container).toHaveTextContent("100%");
    act(() => root.unmount());
    container.remove();
  });

  it("keeps the final value below the window until it is about to scroll in", () => {
    placeAt(1200);
    const io = fakeObserver();
    render(<CountUp value={85} suffix="%" />);
    // Screen readers that read ahead still find the real value.
    expect(screen.getByText("85%")).toBeInTheDocument();
    act(() => io.show());
    expect(screen.getByText(/^\d+%$/)).toBeInTheDocument();
  });
});

describe("TypeLines", () => {
  it("has the whole text from the start and gives each command to screen readers whole", () => {
    render(
      <TypeLines
        prompt="student@lab:~$"
        lines={[{ command: "kubectl get ns" }, { output: "team-a   Active" }]}
        start={500}
        cursor
      />,
    );
    // One piece of text for assistive technology, the characters hidden from it.
    expect(screen.getByText("kubectl get ns")).toHaveClass("visually-hidden");
    expect(screen.getByText(/team-a\s+Active/)).toBeInTheDocument();
  });

  it("types at the given times (the hero reference: 35 characters from 2.4 s in 1.0 s)", () => {
    const { container } = render(
      <TypeLines
        lines={[{ command: "kubectl get ns team-a --show-labels", at: 2400, typeMs: 1000 }]}
      />,
    );
    const chars = [...container.querySelectorAll<HTMLElement>(".ks-char")];
    expect(chars).toHaveLength(35);
    expect(chars[0]!.style.animationDelay).toBe("2400ms");
    expect(chars[34]!.style.animationDelay).toBe("3371ms");
  });

  it("fades output in over 250 ms and a later prompt over 100 ms, as the reference does", () => {
    const { container } = render(
      <TypeLines
        prompt="$"
        lines={[{ command: "a" }, { output: "out" }, { command: "b" }]}
        cursor={{ at: 5000 }}
      />,
    );
    const later = [...container.querySelectorAll<HTMLElement>(".ks-later")];
    expect(later.map((line) => line.style.getPropertyValue("--ks-fade"))).toEqual([
      "250ms",
      "100ms",
      "100ms",
    ]);
    expect(later[2]!.style.getPropertyValue("--ks-at")).toBe("5000ms");
  });
});

describe("usePlayWhenVisible: progress fills and the activity grid", () => {
  it("lets a bar on screen fill with the first paint", () => {
    placeAt(100);
    render(<ProgressBar value={40} label="Kurs progressi" />);
    expect(screen.getByRole("progressbar").firstElementChild).not.toHaveAttribute("data-run");
  });

  it("fills a bar below the window when it scrolls in", () => {
    placeAt(1200);
    const io = fakeObserver();
    render(<ProgressBar value={40} label="Kurs progressi" />);
    const fill = screen.getByRole("progressbar").firstElementChild!;
    expect(fill).not.toHaveAttribute("data-run");
    act(() => io.show());
    expect(fill).toHaveAttribute("data-run", "run");
  });

  it("leaves everything as it is with reduced motion", () => {
    placeAt(1200);
    reducedMotion(true);
    render(<ActivityHeatmap levels={[0, 1, 2]} label="Faollik" />);
    expect(screen.getByRole("img")).not.toHaveAttribute("data-run");
  });

  it("fades the grid in column by column, within the entrance limit", () => {
    placeAt(100);
    const levels = Array.from({ length: 182 }, () => 1 as const);
    const { rerender } = render(<ActivityHeatmap levels={levels} label="Faollik" />);
    const delays = () =>
      [...screen.getByRole("img").children].map((cell) =>
        (cell as HTMLElement).style.getPropertyValue("--ks-delay"),
      );
    // Month: 7 columns, one stagger step (60 ms) apart; the next row starts again.
    expect(delays().slice(0, 8)).toEqual([
      "0ms",
      "60ms",
      "120ms",
      "180ms",
      "240ms",
      "300ms",
      "360ms",
      "0ms",
    ]);
    // Half a year: 26 columns, half a step apart, so the last starts at 750 ms.
    rerender(<ActivityHeatmap levels={levels} layout="half-year" label="Faollik" />);
    expect(delays()[25]).toBe("750ms");
    expect(delays()[26]).toBe("0ms");
  });

  it("gives the ring its value as text", () => {
    placeAt(100);
    render(<ProgressRing value={75} />);
    expect(screen.getByText(/^\d+%$/)).toBeInTheDocument();
  });
});

describe("useBecameTrue: what just happened on screen", () => {
  function Probe({ value }: { value: boolean }) {
    return <span>{useBecameTrue(value) ? "yangi" : "oldin"}</span>;
  }

  it("is true from the render in which the value turned true, not for one true from the start", () => {
    const { rerender } = render(<Probe value={false} />);
    expect(screen.getByText("oldin")).toBeInTheDocument();
    rerender(<Probe value />);
    expect(screen.getByText("yangi")).toBeInTheDocument();
    render(<Probe value />);
    expect(screen.getAllByText("oldin")).toHaveLength(1);
  });

  it("draws the check of a lesson completed on screen, and only then", () => {
    const row = (done: boolean) => (
      <LessonListItem
        variant="sidebar"
        kind="video"
        title="Dars"
        duration="05:56"
        done={done}
        doneLabel="Tugatilgan"
      />
    );
    const box = (container: HTMLElement) => within(container).getByText("Tugatilgan").parentElement;
    const completed = render(row(false));
    completed.rerender(row(true));
    expect(box(completed.container)).toHaveClass("motion-check");
    // A page that opens with the lesson done shows it done, without drawing it again.
    const opened = render(row(true));
    expect(box(opened.container)).not.toHaveClass("motion-check");
  });

  it("throws the same 28 confetti pieces every time, hidden from screen readers", () => {
    const { container } = render(<Confetti />);
    const burst = container.firstElementChild!;
    expect(burst).toHaveAttribute("aria-hidden", "true");
    expect(burst.children).toHaveLength(28);
    expect((burst.children[1] as HTMLElement).style.getPropertyValue("--ks-delay")).toBe("40ms");
  });
});

describe("createFlip", () => {
  const animate = Element.prototype.animate;
  afterEach(() => {
    Element.prototype.animate = animate;
  });

  /** Items at the given tops (px), each keyed by its name. */
  function list(root: HTMLElement, items: [string, number][]) {
    root.replaceChildren();
    for (const [key, top] of items) {
      const item = document.createElement("div");
      item.dataset.flip = key;
      item.getBoundingClientRect = () => ({ top, left: 0 }) as DOMRect;
      root.append(item);
    }
    return Object.fromEntries(
      [...root.children].map((el) => [(el as HTMLElement).dataset.flip!, el]),
    );
  }

  it("slides what moved, fades in what is new one after another, and leaves the rest", () => {
    reducedMotion(false);
    const calls: { key: string; keyframes: Keyframe[]; options: KeyframeAnimationOptions }[] = [];
    Element.prototype.animate = function (this: HTMLElement, keyframes, options) {
      calls.push({ key: this.dataset.flip!, keyframes, options } as never);
      return {} as Animation;
    } as typeof Element.prototype.animate;
    const root = document.createElement("div");
    root.getBoundingClientRect = () => ({ top: 0, left: 0 }) as DOMRect;
    const flip = createFlip();

    list(root, [
      ["a", 0],
      ["b", 100],
      ["c", 200],
    ]);
    flip(root);
    expect(calls).toEqual([]);

    // A filter keeps "c" (now first), drops "a" and "b", and brings in "d" and "e".
    list(root, [
      ["c", 0],
      ["d", 100],
      ["e", 200],
      ["b", 300],
    ]);
    flip(root);
    expect(calls.map((call) => call.key)).toEqual(["c", "d", "e", "b"]);
    expect(calls[0]!.keyframes[0]).toEqual({ transform: "translate(0px, 200px)" });
    expect(calls[1]!.keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    expect([calls[1]!.options.delay, calls[2]!.options.delay]).toEqual([120, 180]);
    expect(calls[3]!.keyframes[0]).toEqual({ transform: "translate(0px, -200px)" });
  });

  it("moves nothing with reduced motion", () => {
    reducedMotion(true);
    const spy = vi.fn();
    Element.prototype.animate = spy;
    const root = document.createElement("div");
    root.getBoundingClientRect = () => ({ top: 0, left: 0 }) as DOMRect;
    const flip = createFlip();
    list(root, [["a", 0]]);
    flip(root);
    list(root, [
      ["b", 0],
      ["a", 100],
    ]);
    flip(root);
    expect(spy).not.toHaveBeenCalled();
  });

  it("measures places in the layout: an entrance still rising is not a move", () => {
    reducedMotion(false);
    const spy = vi.fn();
    Element.prototype.animate = spy;
    // jsdom has no DOMMatrix: a stand-in that reads a CSS matrix() translation.
    vi.stubGlobal(
      "DOMMatrixReadOnly",
      class {
        m41: number;
        m42: number;
        constructor(transform: string) {
          const [, , , , x = 0, y = 0] = transform.slice(7, -1).split(",").map(Number);
          this.m41 = x;
          this.m42 = y;
        }
      },
    );
    // In the document: jsdom computes no style for a detached element.
    const root = document.body.appendChild(document.createElement("div"));
    root.getBoundingClientRect = () => ({ top: 0, left: 0 }) as DOMRect;
    const flip = createFlip();
    // First seen 12px below its place, as <Stagger>'s rise draws it.
    const { a } = list(root, [["a", 112]]);
    (a as HTMLElement).style.transform = "matrix(1, 0, 0, 1, 0, 12)";
    flip(root);
    // Later, at rest at its place (100): it did not move.
    list(root, [["a", 100]]);
    flip(root);
    vi.unstubAllGlobals();
    root.remove();
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("Presence", () => {
  it("marks the child open, and removes it when it has no exit animation", () => {
    const { rerender } = render(
      <Presence present>
        <div>Panel</div>
      </Presence>,
    );
    expect(screen.getByText("Panel")).toHaveAttribute("data-state", "open");
    rerender(
      <Presence present={false}>
        <div>Panel</div>
      </Presence>,
    );
    expect(screen.queryByText("Panel")).toBeNull();
  });
});

describe("SkeletonGroup", () => {
  it("announces loading once and hides the blocks", () => {
    render(<SkeletonGroup label="Yuklanmoqda" />);
    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Yuklanmoqda");
  });
});
