"use client";

import type { Schemas } from "@kubesec/api-client";
import { CheckboxOption, Field, Input, Textarea } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { SOURCE_LANG } from "@/components/content";
import { CodeField } from "@/components/courses/new-course-form";
import { ActionForm } from "@/components/forms/action-form";
import { SelectField } from "@/components/forms/select-field";
import { SlugField, slugOf } from "@/components/forms/slug-field";
import { updateCourse } from "@/lib/actions/courses";
import { list, number, text } from "@/lib/form";
import { COURSE_TAGS, COVERS, pick, PLANS } from "@/lib/options";
import { levelKey, LEVELS } from "@/lib/tones";

/** One author per line: "Ism Familiya — lavozim". */
const toAuthor = (line: string): Schemas["Author"] => {
  const [name = "", ...role] = line.split(" — ");
  return { name: name.trim(), role: role.join(" — ").trim() };
};
const authorLine = ({ name, role }: Schemas["Author"]) => (role ? `${name} — ${role}` : name);

/** "Kurs ma'lumotlari" of AdminCourseEditor.dc.html, with the other fields of the course page. */
export function CourseForm({ id, course }: { id: string; course: Schemas["AdminCourseDetail"] }) {
  const t = useTranslations("courseEditor");
  const tc = useTranslations("courses");
  return (
    <ActionForm
      id={id}
      className="gap-3"
      save={(form) =>
        updateCourse(course.id, {
          title: text(form, "title"),
          code: text(form, "code").toUpperCase(),
          level: Number(text(form, "level")),
          plan: pick(PLANS, text(form, "plan")),
          tag: pick(COURSE_TAGS, text(form, "tag")),
          cover: pick(COVERS, text(form, "cover")),
          blurb: text(form, "blurb"),
          summary: text(form, "summary"),
          description: text(form, "description"),
          topics: list(text(form, "topics"), ","),
          outcomes: list(text(form, "outcomes"), "\n"),
          authors: list(text(form, "authors"), "\n").map(toAuthor),
          hasCertificate: form.has("hasCertificate"),
          featuredRank: number(form, "featuredRank"),
          ...slugOf(form),
        })
      }
    >
      <Field label={t("fields.name")}>
        <Input
          lang={SOURCE_LANG}
          size="md"
          name="title"
          required
          maxLength={200}
          defaultValue={course.title}
        />
      </Field>
      <CodeField defaultValue={course.code} />
      <SelectField
        name="level"
        label={t("fields.level")}
        options={LEVELS}
        optionLabel={(level) => tc(`level.${level}`)}
        defaultValue={levelKey(course.level)}
      />
      <SelectField
        name="plan"
        label={t("fields.plan")}
        options={PLANS}
        optionLabel={(plan) => tc(`plan.${plan}`)}
        defaultValue={course.plan}
      />
      <SelectField
        name="tag"
        label={t("fields.tag")}
        options={COURSE_TAGS}
        optionLabel={(tag) => tc(`tag.${tag}`)}
        defaultValue={course.tag}
      />
      <SelectField
        name="cover"
        label={t("fields.cover")}
        options={COVERS}
        optionLabel={(cover) => t(`covers.${cover}`)}
        defaultValue={course.cover}
      />
      <Field label={t("fields.blurb")} hint={t("hints.blurb")}>
        <Textarea
          lang={SOURCE_LANG}
          name="blurb"
          rows={2}
          maxLength={300}
          defaultValue={course.blurb}
        />
      </Field>
      <Field label={t("fields.summary")} hint={t("hints.summary")}>
        <Textarea
          lang={SOURCE_LANG}
          name="summary"
          rows={3}
          maxLength={1000}
          defaultValue={course.summary}
        />
      </Field>
      <Field label={t("fields.description")}>
        <Textarea
          lang={SOURCE_LANG}
          name="description"
          rows={5}
          maxLength={20_000}
          defaultValue={course.description}
        />
      </Field>
      <Field label={t("fields.topics")} hint={t("hints.topics")}>
        <Input lang={SOURCE_LANG} size="md" name="topics" defaultValue={course.topics.join(", ")} />
      </Field>
      <Field label={t("fields.outcomes")} hint={t("hints.outcomes")}>
        <Textarea
          lang={SOURCE_LANG}
          name="outcomes"
          rows={4}
          defaultValue={course.outcomes.join("\n")}
        />
      </Field>
      <Field label={t("fields.authors")} hint={t("hints.authors")}>
        <Textarea
          lang={SOURCE_LANG}
          name="authors"
          rows={2}
          defaultValue={course.authors.map(authorLine).join("\n")}
        />
      </Field>
      <Field label={t("fields.featuredRank")} hint={t("hints.featuredRank")}>
        <Input
          size="md"
          type="number"
          name="featuredRank"
          min={1}
          defaultValue={course.featuredRank ?? ""}
        />
      </Field>
      <SlugField defaultValue={course.slug} fixed={!!course.publishedAt} />
      <CheckboxOption
        name="hasCertificate"
        value="on"
        defaultChecked={course.hasCertificate}
        label={t("fields.hasCertificate")}
      />
    </ActionForm>
  );
}
