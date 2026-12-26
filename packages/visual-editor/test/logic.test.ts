import type { VisualData } from "@kubesec/visual-lesson/document";
import { checkRules } from "@kubesec/visual-lesson/document";
import { describe, expect, it } from "vitest";
import {
  addGroup,
  addLink,
  addNode,
  addStep,
  changeGroup,
  duplicateStep,
  emptyDocument,
  forSaving,
  HISTORY_LIMIT,
  inDocument,
  moveNode,
  moveStep,
  placeNode,
  placeOf,
  problemsAt,
  record,
  redo,
  removeGroup,
  removeNode,
  removeStep,
  resizeGrid,
  setLinkState,
  setNodeState,
  startHistory,
  toggleWall,
  undo,
  withText,
} from "../src/logic";

/** Two pods in a namespace with a link, built the way the editor builds it. */
function scene(): VisualData {
  let data = emptyDocument();
  data = addGroup(data, "namespace")!.data;
  data = addNode(data, "pod")!.data;
  data = addNode(data, "pod")!.data;
  data = addLink(data, "pod-1", "pod-2")!.data;
  return data;
}

describe("the scene of a visual lesson", () => {
  it("puts a new node on the first free cell, in the group that lies there", () => {
    const data = scene();
    expect(data.scene.nodes.map(({ id, x, y, group }) => ({ id, x, y, group }))).toEqual([
      { id: "pod-1", x: 0, y: 0, group: "namespace-1" },
      { id: "pod-2", x: 1, y: 0, group: "namespace-1" },
    ]);
    expect(checkRules(data)).toEqual([]);
  });

  it("moves a node inside the grid only, and never onto another node", () => {
    const data = scene();
    expect(moveNode(data, "pod-1", -1, 0)).toBe(data);
    expect(moveNode(data, "pod-1", 1, 0)).toBe(data);
    const moved = moveNode(data, "pod-1", 0, 3);
    expect(moved.scene.nodes[0]).toMatchObject({ x: 0, y: 3, group: null });
    const far = placeNode(data, "pod-2", 99, 99);
    expect(far.scene.nodes[1]).toMatchObject({ x: 7, y: 5 });
  });

  it("refuses a loop and a second link between the same nodes", () => {
    const data = scene();
    expect(addLink(data, "pod-1", "pod-1")).toBeNull();
    expect(addLink(data, "pod-1", "pod-2")).toBeNull();
    expect(addLink(data, "pod-2", "pod-1")?.id).toBe("pod-2-pod-1-1");
    expect(addLink(data, "pod-1", "nothing")).toBeNull();
  });

  it("takes a node's links and step states with it", () => {
    let data = scene();
    data = setLinkState(data, 0, "pod-1-pod-2-1", "ok");
    data = setNodeState(data, 0, "pod-2", "highlight");
    const without = removeNode(data, "pod-2");
    expect(without.scene.links).toEqual([]);
    expect(without.steps[0]).toMatchObject({ links: {}, nodes: {} });
    expect(checkRules(without)).toEqual([]);
  });

  it("keeps a group inside the grid and its nodes in step with it", () => {
    let data = scene();
    data = changeGroup(data, "namespace-1", { x: 1, w: 99, h: 0 });
    expect(data.scene.groups?.[0]).toMatchObject({ x: 1, y: 0, w: 7, h: 1 });
    expect(data.scene.nodes.map((node) => node.group)).toEqual([null, "namespace-1"]);
    data = toggleWall(data, 0, "namespace-1");
    const without = removeGroup(data, "namespace-1");
    expect(without.steps[0]?.walls).toEqual([]);
    expect(without.scene.nodes.every((node) => node.group === null)).toBe(true);
  });

  it("never shrinks the grid past what stands in it", () => {
    const data = placeNode(scene(), "pod-2", 6, 4);
    expect(resizeGrid(data, { cols: 4, rows: 4 }).scene.grid).toEqual({ cols: 7, rows: 5 });
    expect(resizeGrid(data, { cols: 99 }).scene.grid).toEqual({ cols: 24, rows: 6 });
  });
});

describe("the steps", () => {
  it("writes only what differs from a link's and a node's usual state", () => {
    let data = scene();
    data = setLinkState(data, 0, "pod-1-pod-2-1", "blocked");
    data = setNodeState(data, 0, "pod-1", "dim");
    expect(data.steps[0]).toMatchObject({
      links: { "pod-1-pod-2-1": "blocked" },
      nodes: { "pod-1": "dim" },
    });
    data = setLinkState(data, 0, "pod-1-pod-2-1", "hidden");
    data = setNodeState(data, 0, "pod-1", "normal");
    expect(data.steps[0]).toMatchObject({ links: {}, nodes: {} });
  });

  it("adds a step that shows what the one before shows, copies, moves and deletes", () => {
    let data = setLinkState(scene(), 0, "pod-1-pod-2-1", "ok");
    data = addStep(data, 0);
    expect(data.steps.map((step) => step.id)).toEqual(["step-1", "step-3", "step-2"]);
    expect(data.steps[1]?.links).toEqual({ "pod-1-pod-2-1": "ok" });
    data = duplicateStep(data, 1);
    expect(data.steps.map((step) => step.id)).toEqual(["step-1", "step-3", "step-4", "step-2"]);
    data = moveStep(data, 3, -1);
    expect(data.steps.map((step) => step.id)).toEqual(["step-1", "step-3", "step-2", "step-4"]);
    expect(moveStep(data, 0, -1)).toBe(data);
    data = removeStep(data, 0);
    expect(data.steps).toHaveLength(3);
    const one = { ...data, steps: data.steps.slice(0, 1) };
    expect(removeStep(one, 0)).toBe(one);
  });
});

describe("the history", () => {
  const next = (data: VisualData, title: string): VisualData => ({
    ...data,
    title: withText(data.title, "uz", title),
  });

  it("goes back and forth, and a new change forgets what was undone", () => {
    let history = startHistory(emptyDocument());
    history = record(history, next(history.present, "a"), null, 0);
    history = record(history, next(history.present, "b"), null, 0);
    history = undo(history);
    expect(history.present.title.uz).toBe("a");
    history = redo(history);
    expect(history.present.title.uz).toBe("b");
    history = undo(undo(undo(history)));
    expect(history.present.title.uz).toBe("");
    history = record(history, next(history.present, "c"), null, 0);
    expect(history.future).toEqual([]);
    expect(redo(history)).toBe(history);
  });

  it("joins the letters typed into one field, and keeps other changes apart", () => {
    let history = startHistory(emptyDocument());
    history = record(history, next(history.present, "N"), "/title", 1000);
    history = record(history, next(history.present, "Ne"), "/title", 1300);
    history = record(history, next(history.present, "Net"), "/title", 1600);
    expect(history.past).toHaveLength(1);
    history = record(history, next(history.present, "Netw"), "/title", 9000);
    history = record(history, next(history.present, "Netwo"), "/summary", 9100);
    expect(history.past).toHaveLength(3);
    expect(undo(history).present.title.uz).toBe("Netw");
  });

  it("keeps at least fifty states", () => {
    let history = startHistory(emptyDocument());
    for (let i = 0; i < HISTORY_LIMIT + 30; i += 1) {
      history = record(history, next(history.present, String(i)), null, 0);
    }
    expect(HISTORY_LIMIT).toBeGreaterThanOrEqual(50);
    expect(history.past).toHaveLength(HISTORY_LIMIT);
  });
});

describe("texts and problems", () => {
  it("drops an emptied translation and what was left empty when saving", () => {
    expect(withText({ uz: "a", ru: "b" }, "ru", "")).toEqual({ uz: "a" });
    expect(withText(null, "en", "x")).toEqual({ uz: "", en: "x" });
    // A third pod, placed outside the namespace: it has no group.
    let data = placeNode(addNode(scene(), "pod")!.data, "pod-3", 5, 4);
    expect(data.scene.nodes[2]).toMatchObject({ x: 5, y: 4, group: null });
    data = {
      ...data,
      title: { uz: "  Sarlavha ", ru: " " },
      goals: [{ uz: " " }, { uz: "Maqsad" }],
      sources: [{ title: "", url: " " }],
      labTemplate: " ",
      steps: data.steps.map((step) => ({
        ...step,
        short: { uz: "" },
        points: [{ uz: "" }],
        code: { language: "yaml", text: "  " },
      })),
    };
    const saved = forSaving(data);
    expect(saved.title).toEqual({ uz: "Sarlavha" });
    expect(saved.goals).toEqual([{ uz: "Maqsad" }]);
    expect(saved.sources).toEqual([]);
    expect(saved.steps[0]).toMatchObject({ points: [] });
    // Absent, not null: the API's format has no null, and refuses one as a wrong type.
    expect(saved).not.toHaveProperty("labTemplate");
    expect(saved).not.toHaveProperty("lastChecked");
    for (const key of ["short", "code"]) expect(saved.steps[0]).not.toHaveProperty(key);
    expect(saved.scene.links?.[0]).not.toHaveProperty("label");
    expect(saved.scene.nodes[0]).toHaveProperty("group", "namespace-1");
    expect(saved.scene.nodes[2]).not.toHaveProperty("group");
    expect(JSON.stringify(saved)).not.toContain("null");
  });

  it("finds a problem's place from its pointer", () => {
    expect(inDocument("/data/steps/2/title/uz")).toBe("/steps/2/title/uz");
    expect(inDocument("/data")).toBe("");
    expect(placeOf("/steps/2/title/uz")).toEqual({ area: "step", index: 2 });
    expect(placeOf("/scene/nodes/3/label/uz")).toEqual({ area: "scene", kind: "node", index: 3 });
    expect(placeOf("/scene/grid/cols")).toEqual({ area: "scene", kind: "grid", index: null });
    expect(placeOf("/labTemplate")).toEqual({ area: "meta" });
    const problems = [
      { field: "/steps/1/title/uz", code: "required", message: "a" },
      { field: "/steps/10/title/uz", code: "required", message: "b" },
    ];
    expect(problemsAt(problems, "/steps/1").map((problem) => problem.message)).toEqual(["a"]);
  });
});
