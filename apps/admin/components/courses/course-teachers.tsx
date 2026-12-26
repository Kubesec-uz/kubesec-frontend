"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Badge, Button, CheckboxOption, SaveStatus, SearchInput } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";
import { Content } from "@/components/content";
import { FormError } from "@/components/form-error";
import { setCourseTeachers } from "@/lib/actions/content";
import { findTeachers } from "@/lib/actions/live";
import { outlineButton } from "@/lib/buttons";
import { appendTeachers } from "@/lib/live";

type Teacher = Schemas["AdminTeacher"];
type Found = { query: string; items: Teacher[]; next: string | null };

const SEARCH_DELAY_MS = 250;

/**
 * The teachers of a course (step 21): accounts with the teacher role who may write its lessons.
 * The chosen ones are listed first; the others are searched by name or e-mail a page at a time
 * (`GET /admin/teachers`) and ticked. "Save" sends the whole list.
 */
export function CourseTeachers({ course, chosen: saved }: { course: string; chosen: Teacher[] }) {
  const t = useTranslations("courseEditor.teachers");
  const tf = useTranslations("form");
  const legend = useId();
  const [chosen, setChosen] = useState(saved);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  // Only the latest request may fill the list: answers can arrive out of order.
  const latest = useRef(0);

  const search = useCallback(async (q: string, cursor?: string) => {
    const request = ++latest.current;
    setState("loading");
    const answer = await findTeachers(q, cursor);
    if (request !== latest.current) return;
    if (!answer.ok) {
      setState("failed");
      return;
    }
    const { items, nextCursor } = answer.data;
    setFound((shown) => ({
      query: q,
      items: cursor && shown ? appendTeachers(shown.items, items) : items,
      next: nextCursor ?? null,
    }));
    setState("ready");
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void search(query.trim()), query ? SEARCH_DELAY_MS : 0);
    return () => clearTimeout(timer);
  }, [query, search]);

  const isChosen = (id: string) => chosen.some((teacher) => teacher.id === id);
  // The chosen stay in sight whatever the search shows.
  const options = appendTeachers(chosen, found?.items ?? []);
  const more = found?.next;
  const toggle = (teacher: Teacher, on: boolean) => {
    setResult(null);
    setChosen((old) =>
      on ? appendTeachers(old, [teacher]) : old.filter((one) => one.id !== teacher.id),
    );
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setResult(null);
        startTransition(async () => {
          const answer = await setCourseTeachers(
            course,
            chosen.map((teacher) => teacher.id),
          );
          startTransition(() => setResult(answer));
        });
      }}
    >
      <p className="text-14 text-muted m-0">{t("text")}</p>
      <SearchInput
        label={t("search")}
        placeholder={t("search")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        // Enter searches; it must not send the form.
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />
      <fieldset
        // The list is being read: assistive technology waits, and so do the browser tests.
        aria-busy={state === "loading" || undefined}
        className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
      >
        <legend id={legend} className="text-14 text-body mb-2 p-0">
          {t("legend", { count: chosen.length })}
        </legend>
        {options.length ? (
          <div className="border-line bg-base flex max-h-64 flex-col gap-1 overflow-y-auto rounded-lg border p-2">
            {options.map((teacher) => (
              <CheckboxOption
                key={teacher.id}
                checked={isChosen(teacher.id)}
                onCheckedChange={(on) => toggle(teacher, on === true)}
                className="rounded-md px-1.5 py-1"
                label={
                  <span className="flex min-w-0 flex-col">
                    <span className="flex flex-wrap items-center gap-2">
                      <Content of={teacher}>{teacher.displayName}</Content>
                      {teacher.status === "invited" ? (
                        <Badge tone="muted" size="sm">
                          {t("invited")}
                        </Badge>
                      ) : null}
                    </span>
                    {teacher.email ? (
                      <span className="text-13 text-muted break-all">{teacher.email}</span>
                    ) : null}
                  </span>
                }
              />
            ))}
          </div>
        ) : null}
      </fieldset>
      <p role="status" className="text-13 text-muted m-0 empty:hidden">
        {state === "loading"
          ? t("loading")
          : state === "ready" && found?.items.length === 0
            ? t("none")
            : null}
      </p>
      {state === "failed" ? (
        <p role="alert" className="text-13 text-danger m-0">
          {t("failed")}
        </p>
      ) : null}
      {more && state === "ready" ? (
        <Button
          type="button"
          variant="outline"
          size="compact"
          className="self-start"
          onClick={() => void search(found.query, more)}
        >
          {t("more")}
        </Button>
      ) : null}
      <Button type="submit" {...outlineButton} className="self-start px-[22px]" loading={pending}>
        {t("save")}
      </Button>
      <SaveStatus
        className="empty:hidden"
        saving={pending}
        savingLabel={tf("saving")}
        saved={Boolean(result?.ok)}
        savedLabel={t("saved")}
      />
      <FormError result={result} />
    </form>
  );
}
