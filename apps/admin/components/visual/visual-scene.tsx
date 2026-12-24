"use client";

import { Button, cn, Field, Input, Select } from "@kubesec/ui";
import {
  GROUP_KINDS,
  NODE_KINDS,
  stepStates,
  type GroupKind,
  type NodeKind,
} from "@kubesec/visual-lesson";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Panel } from "@/components/panel";
import {
  addGroup,
  addLink,
  addNode,
  changeGroup,
  changeLink,
  changeNode,
  LIMITS,
  nextLinkState,
  nextNodeState,
  placeNode,
  problemsAt,
  removeGroup,
  removeLink,
  removeNode,
  resizeGrid,
  setLinkState,
  setNodeState,
  toggleWall,
} from "@/lib/visual";
import { VisualCanvas, type CanvasMode, type Selection } from "./visual-canvas";
import { LocalField, problemLine, RowButton, type Tools } from "./visual-fields";

const MODES: readonly CanvasMode[] = ["arrange", "link", "states"];

/** A whole number from a field; the old value while the field is empty or not a number. */
const whole = (value: string, old: number) => {
  const parsed = Number(value);
  return value.trim() === "" || !Number.isInteger(parsed) ? old : parsed;
};

/**
 * The scene: the grid with its nodes, groups and links, what is chosen in it, and the three
 * things a press in it can mean (see <VisualCanvas>). Everything the canvas does is also a
 * field or a button under it: the cell of a node, the size of a group, the ends of a link.
 */
export function VisualSceneEditor({
  tools,
  selection,
  onSelect,
  mode,
  onMode,
  stepIndex,
  say,
}: {
  tools: Tools;
  selection: Selection;
  onSelect: (selection: Selection) => void;
  mode: CanvasMode;
  onMode: (mode: CanvasMode) => void;
  /** The step whose states the `states` mode shows and changes. */
  stepIndex: number;
  /** Says what happened, for people who do not see the canvas. */
  say: (text: string) => void;
}) {
  const t = useTranslations("visuals.scene");
  const tk = useTranslations("visuals.kinds");
  const ts = useTranslations("visuals.states");
  const { data, edit, language } = tools;
  const [nodeKind, setNodeKind] = useState<NodeKind>("pod");
  const [groupKind, setGroupKind] = useState<GroupKind>("namespace");
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [ends, setEnds] = useState({ from: "", to: "" });
  const { nodes } = data.scene;
  const groups = data.scene.groups ?? [];
  const links = data.scene.links ?? [];
  const step = data.steps[stepIndex];
  const name = (text: { uz: string; ru?: string | null; en?: string | null }, id: string) =>
    text[language] || text.uz || id;
  const nodeName = (id: string) => {
    const node = nodes.find((item) => item.id === id);
    return node ? name(node.label, node.id) : id;
  };

  // What has a problem is outlined in the canvas.
  const marked = new Set<string>();
  nodes.forEach((node, i) => {
    if (problemsAt(tools.problems, `/scene/nodes/${i}`).length > 0) marked.add(node.id);
  });
  groups.forEach((group, i) => {
    if (problemsAt(tools.problems, `/scene/groups/${i}`).length > 0) marked.add(group.id);
  });
  links.forEach((link, i) => {
    if (problemsAt(tools.problems, `/scene/links/${i}`).length > 0) marked.add(link.id);
  });

  const changeMode = (next: CanvasMode) => {
    setLinkFrom(null);
    onMode(next);
  };

  const place = (id: string, x: number, y: number) => {
    const next = placeNode(data, id, x, y);
    if (next === data) {
      say(t("said.blocked", { name: nodeName(id) }));
      return;
    }
    const node = next.scene.nodes.find((item) => item.id === id);
    edit(() => next, `move:${id}`);
    if (node) say(t("said.moved", { name: nodeName(id), x: node.x + 1, y: node.y + 1 }));
  };

  const remove = (target: NonNullable<Selection>) => {
    if (target.type === "node") edit((old) => removeNode(old, target.id));
    if (target.type === "group") edit((old) => removeGroup(old, target.id));
    if (target.type === "link") edit((old) => removeLink(old, target.id));
    onSelect(null);
    say(t("said.removed", { name: target.id }));
  };

  const link = (from: string, to: string) => {
    const added = addLink(data, from, to);
    if (!added) {
      say(t("said.noLink"));
      return false;
    }
    edit(() => added.data);
    onSelect({ type: "link", id: added.id });
    say(t("said.linked", { from: nodeName(from), to: nodeName(to) }));
    return true;
  };

  const pick = (id: string) => {
    if (linkFrom === null) {
      setLinkFrom(id);
      say(t("said.linkFrom", { name: nodeName(id) }));
    } else if (linkFrom === id) {
      setLinkFrom(null);
      say(t("said.linkCancelled"));
    } else {
      link(linkFrom, id);
      setLinkFrom(null);
    }
  };

  const states = step ? stepStates(data, step) : null;
  const chosenNode =
    selection?.type === "node" ? nodes.findIndex((n) => n.id === selection.id) : -1;
  const chosenGroup =
    selection?.type === "group" ? groups.findIndex((g) => g.id === selection.id) : -1;
  const chosenLink =
    selection?.type === "link" ? links.findIndex((l) => l.id === selection.id) : -1;
  const node = nodes[chosenNode];
  const group = groups[chosenGroup];
  const chosen = links[chosenLink];

  return (
    <Panel id="visual-scene" title={t("title")} className="scroll-mt-20">
      <div className="flex flex-wrap items-end gap-3">
        <Field label={t("cols")} className="w-28" error={problemLine(tools, "/scene/grid/cols")}>
          <Input
            size="md"
            type="number"
            min={LIMITS.grid.min}
            max={LIMITS.grid.max}
            value={data.scene.grid.cols}
            onChange={(event) =>
              edit(
                (old) => resizeGrid(old, { cols: whole(event.target.value, old.scene.grid.cols) }),
                "grid",
              )
            }
          />
        </Field>
        <Field label={t("rows")} className="w-28" error={problemLine(tools, "/scene/grid/rows")}>
          <Input
            size="md"
            type="number"
            min={LIMITS.grid.min}
            max={LIMITS.grid.max}
            value={data.scene.grid.rows}
            onChange={(event) =>
              edit(
                (old) => resizeGrid(old, { rows: whole(event.target.value, old.scene.grid.rows) }),
                "grid",
              )
            }
          />
        </Field>
        <Field label={t("nodeKind")} className="w-44">
          <Select
            size="md"
            value={nodeKind}
            onChange={(event) => setNodeKind(event.target.value as NodeKind)}
          >
            {NODE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {tk(`node.${kind}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          type="button"
          variant="outline"
          size="md"
          disabled={nodes.length >= LIMITS.nodes}
          onClick={() => {
            const added = addNode(data, nodeKind);
            if (!added) return say(t("said.full"));
            edit(() => added.data);
            onSelect({ type: "node", id: added.id });
            if (mode !== "arrange") changeMode("arrange");
            say(t("said.added", { name: added.id }));
          }}
        >
          {t("addNode")}
        </Button>
        <Field label={t("groupKind")} className="w-44">
          <Select
            size="md"
            value={groupKind}
            onChange={(event) => setGroupKind(event.target.value as GroupKind)}
          >
            {GROUP_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {tk(`group.${kind}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          type="button"
          variant="outline"
          size="md"
          disabled={groups.length >= LIMITS.groups}
          onClick={() => {
            const added = addGroup(data, groupKind);
            if (!added) return;
            edit(() => added.data);
            onSelect({ type: "group", id: added.id });
            if (mode !== "arrange") changeMode("arrange");
            say(t("said.added", { name: added.id }));
          }}
        >
          {t("addGroup")}
        </Button>
      </div>

      <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
        <legend className="text-14 text-body mb-2 p-0">{t("mode")}</legend>
        {MODES.map((item) => (
          <label
            key={item}
            className={cn(
              "touch-target text-14 flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5",
              "has-focus-visible:outline-accent has-focus-visible:outline-2",
              mode === item
                ? "border-accent bg-accent/10 text-fg"
                : "border-line-strong text-body hover:border-line-stronger",
            )}
          >
            <input
              type="radio"
              name="visual-canvas-mode"
              className="visually-hidden"
              checked={mode === item}
              onChange={() => changeMode(item)}
            />
            {t(`modes.${item}`)}
          </label>
        ))}
      </fieldset>
      <p className="text-13 text-subtle m-0" data-mode-hint>
        {mode === "states"
          ? t("hints.states", { step: stepIndex + 1 })
          : mode === "link"
            ? linkFrom
              ? t("hints.linkTo", { name: nodeName(linkFrom) })
              : t("hints.linkFrom")
            : t("hints.arrange")}
      </p>

      {problemLine(tools, "/scene/nodes") && nodes.length === 0 ? (
        <p role="alert" className="text-13 text-danger m-0">
          {problemLine(tools, "/scene/nodes")}
        </p>
      ) : null}

      <VisualCanvas
        data={data}
        language={language}
        mode={mode}
        step={step}
        selection={selection}
        linkFrom={linkFrom}
        marked={marked}
        onSelect={onSelect}
        onPlace={place}
        onMoveGroup={(id, dx, dy) =>
          edit((old) => {
            const item = (old.scene.groups ?? []).find((g) => g.id === id);
            return item ? changeGroup(old, id, { x: item.x + dx, y: item.y + dy }) : old;
          }, `group:${id}`)
        }
        onResizeGroup={(id, dw, dh) =>
          edit((old) => {
            const item = (old.scene.groups ?? []).find((g) => g.id === id);
            return item ? changeGroup(old, id, { w: item.w + dw, h: item.h + dh }) : old;
          }, `group:${id}`)
        }
        onRemove={remove}
        onPick={pick}
        onNodeState={(id) => {
          const next = nextNodeState(states?.nodes[id] ?? "normal");
          edit((old) => setNodeState(old, stepIndex, id, next));
          say(t("said.state", { name: nodeName(id), state: ts(`node.${next}`) }));
        }}
        onLinkState={(id) => {
          const next = nextLinkState(states?.links[id] ?? "hidden");
          edit((old) => setLinkState(old, stepIndex, id, next));
          say(t("said.state", { name: id, state: ts(`link.${next}`) }));
        }}
        onWall={(id) => edit((old) => toggleWall(old, stepIndex, id))}
      />

      {node ? (
        <fieldset
          data-inspector="node"
          className="border-line-strong m-0 flex min-w-0 flex-col gap-3 rounded-lg border p-3.5"
        >
          <legend className="text-14 text-fg px-1 font-semibold">
            {t("inspector.node", { id: node.id })}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <LocalField
              tools={tools}
              label={t("label")}
              pointer={`/scene/nodes/${chosenNode}/label`}
              value={node.label}
              onChange={(old, label) => changeNode(old, node.id, { label })}
              maxLength={LIMITS.label}
              required
            />
            <Field label={t("kind")}>
              <Select
                size="md"
                value={node.kind}
                onChange={(event) =>
                  edit((old) => changeNode(old, node.id, { kind: event.target.value as NodeKind }))
                }
              >
                {NODE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {tk(`node.${kind}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("column")} error={problemLine(tools, `/scene/nodes/${chosenNode}/x`)}>
              <Input
                size="md"
                type="number"
                min={1}
                max={data.scene.grid.cols}
                value={node.x + 1}
                onChange={(event) =>
                  place(node.id, whole(event.target.value, node.x + 1) - 1, node.y)
                }
              />
            </Field>
            <Field label={t("row")} error={problemLine(tools, `/scene/nodes/${chosenNode}/y`)}>
              <Input
                size="md"
                type="number"
                min={1}
                max={data.scene.grid.rows}
                value={node.y + 1}
                onChange={(event) =>
                  place(node.id, node.x, whole(event.target.value, node.y + 1) - 1)
                }
              />
            </Field>
          </div>
          <div>
            <RowButton danger onClick={() => remove({ type: "node", id: node.id })}>
              {t("removeNode")}
            </RowButton>
          </div>
        </fieldset>
      ) : null}

      {group ? (
        <fieldset
          data-inspector="group"
          className="border-line-strong m-0 flex min-w-0 flex-col gap-3 rounded-lg border p-3.5"
        >
          <legend className="text-14 text-fg px-1 font-semibold">
            {t("inspector.group", { id: group.id })}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <LocalField
              tools={tools}
              label={t("label")}
              pointer={`/scene/groups/${chosenGroup}/label`}
              value={group.label}
              onChange={(old, label) => changeGroup(old, group.id, { label })}
              maxLength={LIMITS.label}
              required
            />
            <Field label={t("kind")}>
              <Select
                size="md"
                value={group.kind}
                onChange={(event) =>
                  edit((old) =>
                    changeGroup(old, group.id, { kind: event.target.value as GroupKind }),
                  )
                }
              >
                {GROUP_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {tk(`group.${kind}`)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ["column", "x", 1],
                ["row", "y", 1],
                ["width", "w", 0],
                ["height", "h", 0],
              ] as const
            ).map(([key, field, shift]) => (
              <Field
                key={field}
                label={t(key)}
                error={problemLine(tools, `/scene/groups/${chosenGroup}/${field}`)}
              >
                <Input
                  size="md"
                  type="number"
                  min={1}
                  data-group-field={field}
                  value={group[field] + shift}
                  onChange={(event) =>
                    edit(
                      (old) =>
                        changeGroup(old, group.id, {
                          [field]: whole(event.target.value, group[field] + shift) - shift,
                        }),
                      `group:${group.id}`,
                    )
                  }
                />
              </Field>
            ))}
          </div>
          <div>
            <RowButton danger onClick={() => remove({ type: "group", id: group.id })}>
              {t("removeGroup")}
            </RowButton>
          </div>
        </fieldset>
      ) : null}

      {chosen ? (
        <fieldset
          data-inspector="link"
          className="border-line-strong m-0 flex min-w-0 flex-col gap-3 rounded-lg border p-3.5"
        >
          <legend className="text-14 text-fg px-1 font-semibold">
            {t("inspector.link", { from: nodeName(chosen.from), to: nodeName(chosen.to) })}
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={t("from")} error={problemLine(tools, `/scene/links/${chosenLink}/from`)}>
              <Select
                size="md"
                value={chosen.from}
                onChange={(event) =>
                  edit((old) => changeLink(old, chosen.id, { from: event.target.value }))
                }
              >
                {nodes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {name(item.label, item.id)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("to")} error={problemLine(tools, `/scene/links/${chosenLink}/to`)}>
              <Select
                size="md"
                value={chosen.to}
                onChange={(event) =>
                  edit((old) => changeLink(old, chosen.id, { to: event.target.value }))
                }
              >
                {nodes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {name(item.label, item.id)}
                  </option>
                ))}
              </Select>
            </Field>
            <LocalField
              tools={tools}
              label={t("linkLabel")}
              pointer={`/scene/links/${chosenLink}/label`}
              value={chosen.label}
              onChange={(old, label) => changeLink(old, chosen.id, { label })}
              maxLength={LIMITS.label}
            />
          </div>
          <div>
            <RowButton danger onClick={() => remove({ type: "link", id: chosen.id })}>
              {t("removeLink")}
            </RowButton>
          </div>
        </fieldset>
      ) : null}

      <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0" data-list="links">
        <legend className="text-14 text-fg mb-2 p-0 font-semibold">
          {t("links", { count: links.length })}
        </legend>
        {links.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {links.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  aria-pressed={selection?.type === "link" && selection.id === item.id}
                  onClick={() => onSelect({ type: "link", id: item.id })}
                  className="touch-target text-14 text-accent hover:text-accent-hover border-0 bg-transparent p-0 text-left underline underline-offset-2"
                >
                  {t("linkName", { from: nodeName(item.from), to: nodeName(item.to) })}
                </button>
                <RowButton
                  danger
                  label={t("removeLinkName", {
                    from: nodeName(item.from),
                    to: nodeName(item.to),
                  })}
                  onClick={() => remove({ type: "link", id: item.id })}
                >
                  {t("remove")}
                </RowButton>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex flex-wrap items-end gap-3">
          <Field label={t("from")} className="w-48">
            <Select
              size="md"
              data-link-end="from"
              value={ends.from}
              onChange={(event) => setEnds({ ...ends, from: event.target.value })}
            >
              <option value="">{t("choose")}</option>
              {nodes.map((item) => (
                <option key={item.id} value={item.id}>
                  {name(item.label, item.id)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("to")} className="w-48">
            <Select
              size="md"
              data-link-end="to"
              value={ends.to}
              onChange={(event) => setEnds({ ...ends, to: event.target.value })}
            >
              <option value="">{t("choose")}</option>
              {nodes.map((item) => (
                <option key={item.id} value={item.id}>
                  {name(item.label, item.id)}
                </option>
              ))}
            </Select>
          </Field>
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={ends.from === "" || ends.to === "" || links.length >= LIMITS.links}
            onClick={() => {
              if (link(ends.from, ends.to)) setEnds({ from: "", to: "" });
            }}
          >
            {t("addLink")}
          </Button>
        </div>
      </fieldset>
    </Panel>
  );
}
