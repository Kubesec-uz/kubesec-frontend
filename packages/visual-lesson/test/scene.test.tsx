import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { resolveLesson } from "../src/document.ts";
import { cellCenter, linkShape, project, viewBox } from "../src/projection.ts";
import { SceneLegend, VisualScene } from "../src/scene.tsx";
import { NODE_KINDS, type Scene, type Step } from "../src/types.ts";
import { readLesson } from "./files.ts";
import { LABELS } from "./labels.ts";

const { slug, data } = readLesson("network-policy");
const lesson = resolveLesson(slug, data, "uz");

const draw = (step: Step) =>
  renderToStaticMarkup(
    <VisualScene
      scene={lesson.scene}
      step={step}
      id="s"
      labels={{ picture: LABELS.picture(step.title) }}
    />,
  );

describe("the projection", () => {
  it("puts x down to the right and y down to the left of the far corner", () => {
    expect(project(0, 0)).toEqual({ x: 0, y: 0 });
    expect(project(1, 0)).toEqual({ x: 31.2, y: 18 });
    expect(project(0, 1)).toEqual({ x: -31.2, y: 18 });
    expect(project(12, 6)).toEqual({ x: 187.2, y: 324 });
    expect(cellCenter(0, 0)).toEqual({ x: 0, y: 18 });
  });

  it("draws a link as an arc above both ends with its mark in the middle", () => {
    const shape = linkShape({ x: 0, y: 100 }, { x: 200, y: 100 });
    expect(shape.d).toBe("M0,100 Q100,50 200,100");
    expect(shape.mark).toEqual({ x: 100, y: 75 });
    // The second and third link of a node carry their marks before and after the middle.
    expect(linkShape({ x: 0, y: 100 }, { x: 200, y: 100 }, 1).mark.x).toBeLessThan(100);
    expect(linkShape({ x: 0, y: 100 }, { x: 200, y: 100 }, 2).mark.x).toBeGreaterThan(100);
    expect(shape.control.y).toBeLessThan(100);
  });

  it("frames the whole scene", () => {
    const [left, top, width, height] = viewBox(lesson.scene, new Map()).split(" ").map(Number);
    for (const node of lesson.scene.nodes) {
      const at = cellCenter(node.x, node.y);
      expect(at.x).toBeGreaterThan(left!);
      expect(at.x).toBeLessThan(left! + width!);
      expect(at.y).toBeGreaterThan(top!);
      expect(at.y).toBeLessThan(top! + height!);
    }
  });
});

describe("the picture of the NetworkPolicy lesson", () => {
  it.each(lesson.steps.map((step, index) => [index + 1, step.id, step] as const))(
    "step %i (%s) is drawn the same way every time",
    async (_number, id, step) => {
      const markup = draw(step);
      expect(draw(step)).toBe(markup);
      await expect(markup).toMatchFileSnapshot(`__snapshots__/network-policy-${id}.svg`);
    },
  );

  it("is one image named after the step and described by its description", () => {
    const step = lesson.steps[1]!;
    document.body.innerHTML = draw(step);
    const svg = document.querySelector("svg")!;
    expect(svg.getAttribute("role")).toBe("img");
    expect(document.getElementById(svg.getAttribute("aria-labelledby")!)?.textContent).toBe(
      `Picture: ${step.title}`,
    );
    expect(document.getElementById(svg.getAttribute("aria-describedby")!)?.textContent).toBe(
      step.description,
    );
  });

  it("gives every link state its own line pattern and sign", () => {
    document.body.innerHTML = draw(lesson.steps[0]!);
    const line = (id: string) => document.querySelector(`[data-link="${id}"] path`)!;
    const sign = (id: string) => document.querySelectorAll(`[data-link="${id}"] path`)[1];
    // Step 1: everything open, frontend → db marked as dangerous.
    expect(document.querySelector('[data-link="fe-be"]')?.getAttribute("data-state")).toBe("ok");
    expect(line("fe-be").getAttribute("stroke-dasharray")).toBeNull();
    expect(line("fe-db").getAttribute("stroke-dasharray")).toBe("1 7");
    expect(sign("fe-db")?.getAttribute("d")).toContain("v6.5");

    document.body.innerHTML = draw(lesson.steps[1]!);
    expect(line("fe-be").getAttribute("stroke-dasharray")).toBe("8 7");
    expect(sign("fe-be")?.getAttribute("d")).toContain("l8,8");
    expect(document.querySelector('[data-wall="team-a"]')?.getAttribute("data-shown")).toBe("true");
    expect(document.querySelector('[data-wall="kube-system"]')?.getAttribute("data-shown")).toBe(
      "false",
    );
  });

  it("hides, dims and rings nodes by their state and fades without motion when asked", () => {
    const step: Step = {
      ...lesson.steps[0]!,
      links: { ...lesson.steps[0]!.links, "be-net": "hidden" },
      nodes: { ...lesson.steps[0]!.nodes, db: "dim", internet: "hidden", backend: "highlight" },
    };
    document.body.innerHTML = draw(step);
    const node = (id: string) => document.querySelector(`[data-node="${id}"]`)!;
    expect(node("db").getAttribute("class")).toContain("opacity-35");
    expect(node("internet").getAttribute("class")).toContain("opacity-0");
    expect(node("backend").querySelector("ellipse")?.getAttribute("class")).toContain(
      "opacity-100",
    );
    expect(node("frontend").querySelector("ellipse")?.getAttribute("class")).toContain("opacity-0");
    const hidden = document.querySelector('[data-link="be-net"]')!;
    expect(hidden.getAttribute("class")).toContain("opacity-0");
    expect(hidden.querySelector("circle")).toBeNull();
    // Every element that changes with the step drops its transition under reduced motion.
    for (const element of document.querySelectorAll("[class*='transition-']")) {
      expect(element.getAttribute("class")).toContain("motion-reduce:transition-none");
    }
  });
});

describe("node kinds", () => {
  it("draws each of the seventeen kinds with its own pictogram", () => {
    const scene: Scene = {
      grid: { cols: 6, rows: 6 },
      groups: [
        { id: "ns", kind: "namespace", label: "ns", x: 0, y: 0, w: 3, h: 3 },
        { id: "n1", kind: "node", label: "node", x: 3, y: 0, w: 3, h: 3 },
        { id: "c", kind: "cluster", label: "cluster", x: 0, y: 0, w: 6, h: 6 },
        { id: "z", kind: "zone", label: "zone", x: 0, y: 3, w: 6, h: 3 },
      ],
      nodes: NODE_KINDS.map((kind, i) => ({
        id: kind,
        kind,
        label: kind,
        x: i % 6,
        y: Math.floor(i / 6) * 2,
      })),
      links: [],
    };
    const markup = renderToStaticMarkup(
      <VisualScene
        scene={scene}
        step={{ links: {}, nodes: {}, walls: ["ns"], description: "All kinds" }}
        id="k"
        labels={{ picture: "Kinds" }}
      />,
    );
    document.body.innerHTML = markup;
    const icons = NODE_KINDS.map((kind) =>
      document.querySelector(`[data-node="${kind}"] path[transform]`)?.getAttribute("d"),
    );
    expect(icons.every(Boolean)).toBe(true);
    expect(new Set(icons).size).toBe(NODE_KINDS.length);
    expect(document.querySelectorAll("[data-group]")).toHaveLength(4);
  });
});

describe("the legend", () => {
  it("names the three link states and the wall", () => {
    document.body.innerHTML = renderToStaticMarkup(
      <SceneLegend labels={{ ...LABELS.scene, picture: "" }} />,
    );
    const items = [...document.querySelectorAll("li")].map((item) => item.textContent);
    expect(items).toEqual(["Allowed", "Blocked", "Risky path", "Policy wall"]);
    expect(document.querySelector("ul")?.getAttribute("aria-label")).toBe("Legend");
  });
});
