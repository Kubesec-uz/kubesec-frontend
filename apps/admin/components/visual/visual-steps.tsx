"use client";

import { cn, Field, Select, Textarea } from "@kubesec/ui";
import {
  CODE_LANGUAGES,
  LINK_STATES,
  NODE_STATES,
  stepStates,
  type CodeLanguage,
  type LinkState,
  type NodeState,
} from "@kubesec/visual-lesson";
import { useTranslations } from "next-intl";
import { Panel } from "@/components/panel";
import {
  addStep,
  changeStep,
  duplicateStep,
  LIMITS,
  moveStep,
  problemsAt,
  removeStep,
  setLinkState,
  setNodeState,
  toggleWall,
  withRich,
} from "@/lib/visual";
import { LocalField, problemLine, RowButton, TextLabel, type Tools } from "./visual-fields";
import { VisualRichTextField } from "./visual-rich-text-field";

/**
 * The steps of the lesson: their order (add, copy, move, delete) and, for the chosen step, its
 * texts in the language shown, its points and code, and what the picture shows at it. The
 * description for screen readers is asked for like the title: a step without it is not saved.
 */
export function VisualSteps({
  tools,
  index,
  onIndex,
  say,
}: {
  tools: Tools;
  index: number;
  onIndex: (index: number) => void;
  say: (text: string) => void;
}) {
  const t = useTranslations("visuals.steps");
  const { data, edit, language } = tools;
  const total = data.steps.length;
  const step = data.steps[index];
  const at = `/steps/${index}`;
  const name = (text: { uz: string; ru?: string | null; en?: string | null }, id: string) =>
    text[language] || text.uz || id;
  const stepName = (i: number) => {
    const item = data.steps[i];
    return item ? name(item.short ?? item.title, "") || name(item.title, "") : "";
  };
  const groups = data.scene.groups ?? [];
  const links = data.scene.links ?? [];
  const nodeName = (id: string) => {
    const node = data.scene.nodes.find((item) => item.id === id);
    return node ? name(node.label, node.id) : id;
  };

  return (
    <Panel id="visual-steps" title={t("title")} className="scroll-mt-20">
      {problemsAt(tools.problems, "/steps").some((problem) => problem.field === "/steps") ? (
        <p role="alert" className="text-13 text-danger m-0">
          {tools.problems.find((problem) => problem.field === "/steps")?.message}
        </p>
      ) : null}
      <nav aria-label={t("timeline")}>
        <ol className="m-0 flex list-none flex-wrap gap-2 p-0" data-timeline>
          {data.steps.map((item, i) => {
            const broken = problemsAt(tools.problems, `/steps/${i}`).length > 0;
            const untranslated = tools.missing.some((pointer) =>
              pointer.startsWith(`/steps/${i}/`),
            );
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-current={i === index ? "step" : undefined}
                  data-broken={broken || undefined}
                  onClick={() => onIndex(i)}
                  className={cn(
                    "touch-target text-14 flex max-w-60 items-center gap-2 rounded-md border px-3 py-2 text-left",
                    i === index
                      ? "border-accent bg-accent/10 text-fg"
                      : "border-line-strong text-body hover:border-line-stronger bg-transparent",
                    broken ? "border-danger" : "",
                  )}
                >
                  <span className="font-mono">{i + 1}</span>
                  <span lang={language} className="truncate">
                    {stepName(i) || t("untitled")}
                  </span>
                  {broken ? <span className="text-danger text-12">{t("broken")}</span> : null}
                  {untranslated ? (
                    <span className="text-warning text-12">{t("untranslated")}</span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="flex flex-wrap gap-2">
        <RowButton
          disabled={total >= LIMITS.steps.max}
          onClick={() => {
            edit((old) => addStep(old, index));
            onIndex(index + 1);
            say(t("said.added", { n: index + 2 }));
          }}
        >
          {t("add")}
        </RowButton>
        <RowButton
          disabled={total >= LIMITS.steps.max}
          onClick={() => {
            edit((old) => duplicateStep(old, index));
            onIndex(index + 1);
            say(t("said.duplicated", { n: index + 2 }));
          }}
        >
          {t("duplicate")}
        </RowButton>
        <RowButton
          disabled={index === 0}
          onClick={() => {
            edit((old) => moveStep(old, index, -1));
            onIndex(index - 1);
            say(t("said.moved", { n: index, total }));
          }}
        >
          {t("earlier")}
        </RowButton>
        <RowButton
          disabled={index >= total - 1}
          onClick={() => {
            edit((old) => moveStep(old, index, 1));
            onIndex(index + 1);
            say(t("said.moved", { n: index + 2, total }));
          }}
        >
          {t("later")}
        </RowButton>
        <RowButton
          danger
          disabled={total <= 1}
          onClick={() => {
            edit((old) => removeStep(old, index));
            onIndex(Math.max(0, Math.min(index, total - 2)));
            say(t("said.removed", { n: index + 1 }));
          }}
        >
          {t("remove")}
        </RowButton>
      </div>

      {step ? (
        // Another step is another form: its fields never keep the old step's text.
        <div key={step.id} className="flex flex-col gap-3.5" data-step-form={index}>
          <h3 className="font-heading text-16 text-fg m-0 font-bold">
            {t("heading", { n: index + 1, total })}
          </h3>
          <div className="grid gap-3.5 sm:grid-cols-[1fr_2fr]">
            <LocalField
              tools={tools}
              label={t("short")}
              hint={t("shortHint")}
              pointer={`${at}/short`}
              value={step.short}
              onChange={(old, short) => changeStep(old, index, { short })}
              maxLength={LIMITS.short}
            />
            <LocalField
              tools={tools}
              label={t("stepTitle")}
              pointer={`${at}/title`}
              value={step.title}
              onChange={(old, title) => changeStep(old, index, { title })}
              maxLength={LIMITS.title}
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <TextLabel tools={tools} pointer={`${at}/text`}>
              <span className="text-14 text-fg font-semibold">{t("text")}</span>
            </TextLabel>
            <VisualRichTextField
              // The field holds the text as typed; another language is another text.
              key={language}
              lang={language}
              value={step.text[language] ?? []}
              error={problemLine(tools, `${at}/text`)}
              onChange={(nodes) =>
                edit((old) => {
                  const current = old.steps[index];
                  return current
                    ? changeStep(old, index, { text: withRich(current.text, language, nodes) })
                    : old;
                }, `${at}/text`)
              }
            />
          </div>
          <LocalField
            tools={tools}
            label={t("description")}
            hint={t("descriptionHint")}
            pointer={`${at}/description`}
            value={step.description}
            onChange={(old, description) => changeStep(old, index, { description })}
            rows={3}
            maxLength={LIMITS.description}
            required
          />

          <fieldset className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0" data-list="points">
            <legend className="text-14 text-fg mb-2 p-0 font-semibold">{t("points")}</legend>
            {(step.points ?? []).map((point, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2.5">
                <div className="min-w-0 flex-1 basis-60">
                  <LocalField
                    tools={tools}
                    label={t("point", { n: i + 1 })}
                    pointer={`${at}/points/${i}`}
                    value={point}
                    onChange={(old, value) =>
                      changeStep(old, index, {
                        points: (old.steps[index]?.points ?? []).map((item, j) =>
                          j === i ? value : item,
                        ),
                      })
                    }
                    maxLength={LIMITS.title}
                  />
                </div>
                <RowButton
                  danger
                  label={t("removePoint", { n: i + 1 })}
                  onClick={() =>
                    edit((old) =>
                      changeStep(old, index, {
                        points: (old.steps[index]?.points ?? []).filter((_, j) => j !== i),
                      }),
                    )
                  }
                >
                  {t("removeItem")}
                </RowButton>
              </div>
            ))}
            <div>
              <RowButton
                disabled={(step.points ?? []).length >= LIMITS.points}
                onClick={() =>
                  edit((old) =>
                    changeStep(old, index, {
                      points: [...(old.steps[index]?.points ?? []), { uz: "" }],
                    }),
                  )
                }
              >
                {t("addPoint")}
              </RowButton>
            </div>
          </fieldset>

          <div className="grid gap-3.5 sm:grid-cols-[12rem_1fr]">
            <Field label={t("codeLanguage")}>
              <Select
                size="md"
                value={step.code?.language ?? "yaml"}
                onChange={(event) =>
                  edit((old) =>
                    changeStep(old, index, {
                      code: {
                        language: event.target.value as CodeLanguage,
                        text: old.steps[index]?.code?.text ?? "",
                      },
                    }),
                  )
                }
              >
                {CODE_LANGUAGES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("code")} hint={t("codeHint")} error={problemLine(tools, `${at}/code`)}>
              <Textarea
                rows={6}
                spellCheck={false}
                maxLength={LIMITS.code}
                data-field={`${at}/code`}
                className="text-13 font-mono whitespace-pre"
                value={step.code?.text ?? ""}
                onChange={(event) =>
                  edit(
                    (old) =>
                      changeStep(old, index, {
                        code: {
                          language: old.steps[index]?.code?.language ?? "yaml",
                          text: event.target.value,
                        },
                      }),
                    `${at}/code`,
                  )
                }
              />
            </Field>
          </div>

          <StepStates
            tools={tools}
            index={index}
            labels={{
              nodeName,
              groupName: (id) => name(groups.find((g) => g.id === id)?.label ?? { uz: id }, id),
            }}
          />
          {links.length === 0 && data.scene.nodes.length === 0 ? (
            <p className="text-13 text-subtle m-0">{t("noScene")}</p>
          ) : null}
        </div>
      ) : null}
    </Panel>
  );
}

/** What the picture shows at a step, as lists: the same as pressing in the canvas. */
function StepStates({
  tools,
  index,
  labels,
}: {
  tools: Tools;
  index: number;
  labels: { nodeName: (id: string) => string; groupName: (id: string) => string };
}) {
  const t = useTranslations("visuals.steps");
  const ts = useTranslations("visuals.states");
  const { data, edit } = tools;
  const step = data.steps[index];
  if (!step) return null;
  const states = stepStates(data, step);
  const links = data.scene.links ?? [];
  const groups = data.scene.groups ?? [];
  const walls = new Set(step.walls ?? []);
  return (
    <div className="grid gap-3.5 lg:grid-cols-3" data-step-states>
      <fieldset className="border-line-strong m-0 flex min-w-0 flex-col gap-2 rounded-lg border p-3.5">
        <legend className="text-14 text-fg px-1 font-semibold">{t("linkStates")}</legend>
        {links.length === 0 ? <p className="text-13 text-subtle m-0">{t("noLinks")}</p> : null}
        {links.map((link) => (
          <Field
            key={link.id}
            label={t("linkName", {
              from: labels.nodeName(link.from),
              to: labels.nodeName(link.to),
            })}
            error={problemLine(tools, `/steps/${index}/links/${link.id}`)}
          >
            <Select
              size="md"
              data-link-state={link.id}
              value={states.links[link.id] ?? "hidden"}
              onChange={(event) =>
                edit((old) => setLinkState(old, index, link.id, event.target.value as LinkState))
              }
            >
              {LINK_STATES.map((state) => (
                <option key={state} value={state}>
                  {ts(`link.${state}`)}
                </option>
              ))}
            </Select>
          </Field>
        ))}
      </fieldset>
      <fieldset className="border-line-strong m-0 flex min-w-0 flex-col gap-2 rounded-lg border p-3.5">
        <legend className="text-14 text-fg px-1 font-semibold">{t("nodeStates")}</legend>
        {data.scene.nodes.length === 0 ? (
          <p className="text-13 text-subtle m-0">{t("noNodes")}</p>
        ) : null}
        {data.scene.nodes.map((node) => (
          <Field
            key={node.id}
            label={labels.nodeName(node.id)}
            error={problemLine(tools, `/steps/${index}/nodes/${node.id}`)}
          >
            <Select
              size="md"
              data-node-state={node.id}
              value={states.nodes[node.id] ?? "normal"}
              onChange={(event) =>
                edit((old) => setNodeState(old, index, node.id, event.target.value as NodeState))
              }
            >
              {NODE_STATES.map((state) => (
                <option key={state} value={state}>
                  {ts(`node.${state}`)}
                </option>
              ))}
            </Select>
          </Field>
        ))}
      </fieldset>
      <fieldset className="border-line-strong m-0 flex min-w-0 flex-col gap-2 rounded-lg border p-3.5">
        <legend className="text-14 text-fg px-1 font-semibold">{t("walls")}</legend>
        {groups.length === 0 ? <p className="text-13 text-subtle m-0">{t("noGroups")}</p> : null}
        {groups.map((group) => (
          <label
            key={group.id}
            className="touch-target text-14 text-body flex items-center gap-2.5"
          >
            <input
              type="checkbox"
              data-wall={group.id}
              className="accent-accent size-4"
              checked={walls.has(group.id)}
              onChange={() => edit((old) => toggleWall(old, index, group.id))}
            />
            {labels.groupName(group.id)}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
