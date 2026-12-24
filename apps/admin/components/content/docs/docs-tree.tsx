"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Badge, Button, EmptyState, Field, Input, Select } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { ConfirmDialog } from "@/components/forms/ask-dialog";
import { localeNames, locales, type Locale } from "@/i18n/config";
import { createDocNode, deleteDocNode, moveDocNode, nameDocSection } from "@/lib/actions/content";
import { outlineButton } from "@/lib/buttons";
import {
  deletable,
  depthOf,
  DOC_LEVELS,
  DOC_SLUG,
  nodeTitle,
  sectionsOf,
  trailOf,
} from "@/lib/content";
import { routes } from "@/lib/navigation";
import { contentStateTone } from "@/lib/tones";

type Node = Schemas["AdminDocNode"];

const control =
  "touch-target border-line-strong text-13 text-body hover:border-line-stronger hover:text-fg rounded-xs border px-[9px] py-[5px] aria-disabled:cursor-not-allowed aria-disabled:opacity-45";
const TOP = "top";

/**
 * The docs tree (step 21 contract, 4): sections and pages, at most four levels deep. Every change
 * is saved at once: a new section or page goes to the end of its section, "↑" and "↓" put a node
 * among its neighbours, "move to" puts it into another section, and a node nothing of which was
 * ever published, with nothing under it, can be deleted. A section has a title and a slug per
 * language (Uzbek first; a language without its own uses the Uzbek ones); a page's are part of
 * its text, written in its editor.
 */
export function DocsTree({ tree }: { tree: Node[] }) {
  const t = useTranslations("contentEditor.docs");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [said, setSaid] = useState("");
  const [naming, setNaming] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Node | null>(null);
  const [pending, startTransition] = useTransition();
  const locale = useLocale();
  const sections = sectionsOf(tree);

  const run = (
    action: () => Promise<ActionResult>,
    done: string,
    after?: (data: unknown) => void,
  ) =>
    new Promise<ActionResult>((resolve) => {
      setResult(null);
      setSaid("");
      startTransition(async () => {
        const answer = await action();
        startTransition(() => {
          if (answer.ok) {
            setSaid(done);
            after?.(answer.data);
          } else setResult(answer);
          resolve(answer);
        });
      });
    });

  const title = (node: Node) =>
    nodeTitle(node, locale) ?? t(node.kind === "section" ? "unnamed" : "untitled");

  const add = (kind: Schemas["DocNodeKind"], parent: Node | null) =>
    run(
      () => createDocNode(kind, parent?.id ?? null),
      t(kind === "section" ? "said.sectionAdded" : "said.pageAdded"),
      (data) => {
        // A new section has no name yet: its name form opens at once.
        const id = (data as { id?: string } | null)?.id;
        if (kind === "section" && id) setNaming(id);
      },
    );

  const rows = (nodes: Node[], depth: number) => (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
      {nodes.map((node, index) => (
        <li key={node.id} data-node={node.id} className="flex flex-col gap-2.5">
          <NodeRow
            node={node}
            name={title(node)}
            depth={depth}
            first={index === 0}
            last={index === nodes.length - 1}
            pending={pending}
            targets={sections.filter(({ node: section, depth: at }) => {
              // Not into itself or under itself, not where it already is, not too deep.
              const inside = trailOf([node], section.id) !== null;
              const here = section.children.some((child) => child.id === node.id);
              return !inside && !here && at + depthOf(node) <= DOC_LEVELS;
            })}
            atTop={depth === 1}
            targetName={title}
            namesOpen={naming === node.id}
            onNames={() => setNaming(naming === node.id ? null : node.id)}
            onMove={(step) =>
              run(() => moveDocNode(node.id, index + step), t("said.moved", { name: title(node) }))
            }
            onMoveTo={(target) =>
              run(
                () =>
                  moveDocNode(
                    node.id,
                    // To the end of the section it goes to.
                    target === null
                      ? tree.length
                      : (sections.find(({ node: section }) => section.id === target)?.node.children
                          .length ?? 0),
                    { id: target },
                  ),
                t("said.moved", { name: title(node) }),
              )
            }
            onAdd={(kind) => add(kind, node)}
            onDelete={() => setDeleting(node)}
            onNamed={(language, name) =>
              run(
                () => nameDocSection(node.id, language, name),
                t("said.named", { language: localeNames[language] }),
              )
            }
          />
          {node.children.length > 0 ? (
            <div className="border-line ml-3 border-l pl-3 sm:ml-5 sm:pl-4">
              {rows(node.children, depth + 1)}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap gap-2.5">
        <Button
          type="button"
          {...outlineButton}
          disabled={pending}
          onClick={() => add("section", null)}
        >
          {t("addSection")}
        </Button>
        <Button
          type="button"
          {...outlineButton}
          disabled={pending}
          onClick={() => add("page", null)}
        >
          {t("addPage")}
        </Button>
      </div>
      <FormError result={result} />
      <span role="status" aria-live="polite" className="text-14 text-green-light empty:hidden">
        {said}
      </span>
      {tree.length === 0 ? <EmptyState title={t("empty")} /> : rows(tree, 1)}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => (open ? undefined : setDeleting(null))}
        title={t("deleteConfirm.title")}
        text={deleting ? t("deleteConfirm.text", { name: title(deleting) }) : ""}
        action={t("deleteConfirm.action")}
        run={async () => {
          const node = deleting;
          if (!node) return { ok: true, data: null };
          return run(() => deleteDocNode(node.id), t("said.deleted", { name: title(node) }));
        }}
      />
    </div>
  );
}

function NodeRow({
  node,
  name,
  depth,
  first,
  last,
  pending,
  targets,
  atTop,
  targetName,
  namesOpen,
  onNames,
  onMove,
  onMoveTo,
  onAdd,
  onDelete,
  onNamed,
}: {
  node: Node;
  name: string;
  depth: number;
  first: boolean;
  last: boolean;
  pending: boolean;
  targets: { node: Node; depth: number }[];
  atTop: boolean;
  targetName: (node: Node) => string;
  namesOpen: boolean;
  onNames: () => void;
  onMove: (step: -1 | 1) => void;
  onMoveTo: (target: string | null) => void;
  onAdd: (kind: Schemas["DocNodeKind"]) => void;
  onDelete: () => void;
  onNamed: (locale: Locale, name: Schemas["SectionName"]) => Promise<ActionResult>;
}) {
  const t = useTranslations("contentEditor.docs");
  const ts = useTranslations("contentEditor.state");
  const [target, setTarget] = useState("");
  const why = useId();
  const section = node.kind === "section";
  const canDelete = deletable(node);
  // A page under the top level may also go to the top level; a section too.
  const options = [...(atTop ? [] : [TOP]), ...targets.map(({ node: one }) => one.id)];
  return (
    <div
      role="group"
      aria-label={name}
      className="border-line-strong bg-surface flex min-w-0 flex-col gap-3 rounded-lg border p-3.5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={section ? "muted" : "blue"} size="sm">
              {t(section ? "section" : "page")}
            </Badge>
            {section ? (
              <span className="text-15 text-fg font-semibold wrap-anywhere">{name}</span>
            ) : (
              <Link
                href={routes.docsPage(node.id, "uz")}
                className="text-15 text-fg hover:text-accent-hover touch-target font-semibold wrap-anywhere underline underline-offset-2"
              >
                {name}
              </Link>
            )}
          </span>
          {node.path ? (
            <span className="text-13 text-subtle font-mono wrap-anywhere">
              /uz/docs/{node.path}
            </span>
          ) : null}
        </div>
        <span className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-label={t("moveUp", { name })}
            aria-disabled={first || pending || undefined}
            onClick={() => (first || pending ? undefined : onMove(-1))}
            className={control}
          >
            <span aria-hidden="true">↑</span>
          </button>
          <button
            type="button"
            aria-label={t("moveDown", { name })}
            aria-disabled={last || pending || undefined}
            onClick={() => (last || pending ? undefined : onMove(1))}
            className={control}
          >
            <span aria-hidden="true">↓</span>
          </button>
          <button
            type="button"
            aria-label={t("delete", { name })}
            aria-disabled={!canDelete || pending || undefined}
            // Why it cannot be deleted is read with the button.
            aria-describedby={canDelete ? undefined : why}
            onClick={() => (canDelete && !pending ? onDelete() : undefined)}
            className={`${control} hover:border-line-danger hover:text-danger`}
          >
            <span aria-hidden="true">✕</span>
          </button>
          {canDelete ? null : (
            <span id={why} className="sr-only">
              {t("deleteNo")}
            </span>
          )}
        </span>
      </div>

      {/* Per language: a page's state (a link to that language's editor), a section's name. */}
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {locales.map((language) => {
          const summary = node.locales?.[language];
          const own = node.names?.[language];
          return (
            <li key={language} data-language={language} className="flex items-center gap-1.5">
              {summary ? (
                <Link
                  href={routes.docsPage(node.id, language)}
                  className="touch-target flex items-center gap-1.5"
                >
                  {/* Which page: the visible words (language and state) follow it in the name. */}
                  <span className="sr-only">{t("editIn", { name })}</span>
                  <span lang={language} className="text-13 text-body underline underline-offset-2">
                    {localeNames[language]}
                  </span>
                  <Badge tone={contentStateTone[summary.state]} size="sm">
                    {ts(summary.state)}
                  </Badge>
                </Link>
              ) : (
                <>
                  <span lang={language} className="text-13 text-body">
                    {localeNames[language]}
                  </span>
                  <Badge tone={own ? "green" : "muted"} size="sm">
                    {own ? t("named") : t(language === "uz" ? "nameMissing" : "nameUzbek")}
                  </Badge>
                </>
              )}
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-end gap-2.5">
        {section ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="md"
              aria-expanded={namesOpen}
              onClick={onNames}
            >
              {t("names")}
            </Button>
            {depth < DOC_LEVELS ? (
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={pending}
                // The name starts with the words on the button.
                aria-label={`${t("addPage")}: ${name}`}
                onClick={() => onAdd("page")}
              >
                {t("addPage")}
              </Button>
            ) : null}
            {/* A section under this one must still have room for its own pages. */}
            {depth < DOC_LEVELS - 1 ? (
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={pending}
                aria-label={`${t("addSection")}: ${name}`}
                onClick={() => onAdd("section")}
              >
                {t("addSection")}
              </Button>
            ) : null}
          </>
        ) : null}
        {options.length > 0 ? (
          <>
            <Field label={t("moveTo", { name })} className="flex-[0_1_240px]">
              <Select size="md" value={target} onChange={(event) => setTarget(event.target.value)}>
                <option value="">{t("moveChoose")}</option>
                {options.map((id) => {
                  const found = targets.find(({ node: one }) => one.id === id);
                  return (
                    <option key={id} value={id}>
                      {found
                        ? `${"— ".repeat(found.depth - 1)}${targetName(found.node)}`
                        : t("topLevel")}
                    </option>
                  );
                })}
              </Select>
            </Field>
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={pending || target === ""}
              aria-label={t("moveHere", { name })}
              onClick={() => {
                onMoveTo(target === TOP ? null : target);
                setTarget("");
              }}
            >
              {t("move")}
            </Button>
          </>
        ) : null}
      </div>

      {section && namesOpen ? (
        <SectionNames node={node} pending={pending} onNamed={onNamed} />
      ) : null}
    </div>
  );
}

/** A section's title and slug in each language, each saved on its own. */
function SectionNames({
  node,
  pending,
  onNamed,
}: {
  node: Node;
  pending: boolean;
  onNamed: (locale: Locale, name: Schemas["SectionName"]) => Promise<ActionResult>;
}) {
  const t = useTranslations("contentEditor.docs");
  const [names, setNames] = useState(() => ({
    uz: { title: node.names?.uz?.title ?? "", slug: node.names?.uz?.slug ?? "" },
    ru: { title: node.names?.ru?.title ?? "", slug: node.names?.ru?.slug ?? "" },
    en: { title: node.names?.en?.title ?? "", slug: node.names?.en?.slug ?? "" },
  }));
  const [checked, setChecked] = useState<Locale | null>(null);
  const hasUzbek = Boolean(node.names?.uz);
  return (
    <div className="border-line flex flex-col gap-3 border-t pt-3">
      <p className="text-13 text-muted m-0">{t("namesHint")}</p>
      {locales.map((language) => {
        const name = names[language];
        const edit = (changed: Partial<Schemas["SectionName"]>) =>
          setNames((old) => ({ ...old, [language]: { ...old[language], ...changed } }));
        const waits = language !== "uz" && !hasUzbek;
        const badTitle = checked === language && name.title.trim() === "";
        const badSlug = checked === language && !DOC_SLUG.test(name.slug.trim());
        return (
          <form
            key={language}
            noValidate
            aria-label={t("nameOf", { language: localeNames[language] })}
            className="flex flex-wrap items-end gap-2.5"
            onSubmit={(event) => {
              event.preventDefault();
              setChecked(language);
              if (name.title.trim() === "" || !DOC_SLUG.test(name.slug.trim())) return;
              void onNamed(language, name).then((answer) => {
                if (answer.ok) setChecked(null);
              });
            }}
          >
            <Field
              label={t("nameTitle", { language: localeNames[language] })}
              error={badTitle ? t("required") : undefined}
              className="flex-[2_1_200px]"
            >
              <Input
                lang={language}
                size="md"
                required
                aria-required
                maxLength={200}
                disabled={waits}
                value={name.title}
                onChange={(event) => edit({ title: event.target.value })}
              />
            </Field>
            <Field
              label={t("nameSlug", { language: localeNames[language] })}
              error={badSlug ? t("slugRule") : undefined}
              className="flex-[1_1_160px]"
            >
              <Input
                size="md"
                className="font-mono"
                autoCapitalize="none"
                spellCheck={false}
                required
                aria-required
                maxLength={120}
                disabled={waits}
                value={name.slug}
                onChange={(event) => edit({ slug: event.target.value })}
              />
            </Field>
            <Button type="submit" variant="outline" size="md" disabled={pending || waits}>
              {t("saveName")}
            </Button>
          </form>
        );
      })}
    </div>
  );
}
