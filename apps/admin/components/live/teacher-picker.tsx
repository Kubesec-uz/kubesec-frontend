"use client";

import type { Schemas } from "@kubesec/api-client";
import { Badge, Button, RadioOption, RadioOptionGroup, SearchInput } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Content } from "@/components/content";
import { findTeachers } from "@/lib/actions/live";
import { appendTeachers, teacherOptions } from "@/lib/live";

type Teacher = Schemas["AdminTeacher"];
type Found = { query: string; items: Teacher[]; next: string | null };

const SEARCH_DELAY_MS = 250;

/**
 * The teacher of a new lesson: accounts with the teacher role (`GET /admin/teachers`), searched by
 * name or e-mail and shown a page at a time. The choice is sent as `teacherId`.
 */
export function TeacherPicker() {
  const t = useTranslations("live.schedule");
  const legend = useId();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [chosen, setChosen] = useState<Teacher | null>(null);
  // Only the latest request may fill the list: answers can arrive out of order.
  const latest = useRef(0);

  const search = useCallback(async (q: string, cursor?: string) => {
    const request = ++latest.current;
    setState("loading");
    const result = await findTeachers(q, cursor);
    if (request !== latest.current) return;
    if (!result.ok) {
      setState("failed");
      return;
    }
    const { items, nextCursor } = result.data;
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

  const options = teacherOptions(chosen, found?.items ?? []);
  const more = found?.next;
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend id={legend} className="text-14 text-body mb-2">
        {t("teacher")}
      </legend>
      <SearchInput
        label={t("teacherSearch")}
        placeholder={t("teacherSearch")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        // Enter searches; it must not send the whole form.
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />
      {options.length ? (
        <RadioOptionGroup
          name="teacherId"
          required
          aria-labelledby={legend}
          value={chosen?.id ?? ""}
          onValueChange={(id) => setChosen(options.find((teacher) => teacher.id === id) ?? null)}
          className="border-line bg-base flex max-h-56 flex-col gap-1 overflow-y-auto rounded-lg border p-2"
        >
          {options.map((teacher) => (
            <RadioOption
              key={teacher.id}
              value={teacher.id}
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
        </RadioOptionGroup>
      ) : null}
      <p role="status" className="text-13 text-muted empty:hidden">
        {state === "loading"
          ? t("teacherLoading")
          : state === "ready" && found?.items.length === 0
            ? t("teacherNone")
            : null}
      </p>
      {state === "failed" ? (
        <p role="alert" className="text-13 text-danger">
          {t("teacherFailed")}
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
          {t("teacherMore")}
        </Button>
      ) : null}
    </fieldset>
  );
}
