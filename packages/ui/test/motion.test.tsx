import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CountUp,
  createFlip,
  formatCount,
  Presence,
  Reveal,
  SkeletonGroup,
  Stagger,
  TypeLines,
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

/** A controllable IntersectionObserver: `show()` reports every watched element as visible. */
function fakeObserver() {
  const watched = new Set<{ cb: IntersectionObserverCallback; el: Element }>();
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
});

describe("CountUp", () => {
  it("formats like formatNumber, with a decimal comma", () => {
    expect(formatCount(12400)).toBe("12 400");
    expect(formatCount(4.8, 1)).toBe("4,8");
    expect(formatCount(-1500)).toBe("−1 500");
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
