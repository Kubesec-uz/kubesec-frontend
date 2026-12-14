import { AdminPageHeader, Badge, Button, Field, Input, Textarea } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Panel } from "@/components/panel";
import { examBuilder } from "@/lib/mock/exams";
import { missingTarget } from "@/lib/mock/targets";
import { webUrl } from "@/lib/web";
import { outlineButton } from "@/lib/buttons";

/** No API yet: "Saqlash" posts to a no-op action (agreed). */
async function saveExam() {
  "use server";
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  if (id !== examBuilder.id) return {};
  const t = await getTranslations("examBuilder");
  return { title: t("title") };
}

/**
 * AdminExams.dc.html — /exams/[id], only for the POD-210 final exam. The correct answer is a
 * radio choice (CSS shows the green border and "To'g'ri javob"). "+ Variant" and "+ Yangi savol"
 * are `#`. The question field takes its own height (the design's grows to 220px).
 */
export default async function ExamBuilderPage({ params }: Props) {
  const { id } = await params;
  if (id !== examBuilder.id) notFound();
  const t = await getTranslations("examBuilder");
  const e = examBuilder;
  const q = e.question;

  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("breadcrumb", { exam: e.title })}
        actions={
          <>
            <Button asChild {...outlineButton}>
              <a href={webUrl(e.publicPath)}>{t("preview")}</a>
            </Button>
            <Button type="submit" form="exam-form">
              {t("save")}
            </Button>
          </>
        }
      />
      <form id="exam-form" action={saveExam} className="contents">
        <Panel id="exam-settings" title={t("settings")}>
          <div className="flex flex-wrap gap-3.5">
            <Field label={t("fields.timeLimit")} className="flex-[1_1_220px]">
              <Input size="md" name="timeLimit" defaultValue={e.settings.timeLimit} />
            </Field>
            <Field label={t("fields.passMark")} className="flex-[1_1_220px]">
              <Input size="md" name="passMark" defaultValue={e.settings.passMark} />
            </Field>
            <Field label={t("fields.attempts")} className="flex-[1_1_220px]">
              <Input size="md" name="attempts" defaultValue={e.settings.attempts} />
            </Field>
          </div>
        </Panel>
        <Panel id="exam-question" title={t("question", { n: q.number })}>
          <Field label={t("fields.text")}>
            <Textarea name="text" rows={4} defaultValue={q.text} />
          </Field>
          <fieldset className="m-0 flex flex-col gap-3.5 border-0 p-0">
            <legend className="visually-hidden">{t("correctLegend")}</legend>
            {q.options.map((option, i) => (
              <label
                key={option}
                className="group rounded-input border-line-strong bg-base text-15 text-fg has-[:checked]:border-green-light flex cursor-pointer items-center gap-3 border px-3.5 py-3"
              >
                <input
                  type="radio"
                  name="correct"
                  value={i}
                  defaultChecked={i === q.correct}
                  className="border-line-stronger checked:border-green-light checked:bg-green-light box-content size-4 shrink-0 cursor-pointer appearance-none rounded-full border-2"
                />
                <span className="flex-1">{option}</span>
                <Badge tone="green" className="hidden group-has-[:checked]:inline-flex">
                  {t("correct")}
                </Badge>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild {...outlineButton}>
              <a href={missingTarget}>{t("addOption")}</a>
            </Button>
            <Button asChild {...outlineButton}>
              <a href={missingTarget}>{t("addQuestion")}</a>
            </Button>
          </div>
        </Panel>
      </form>
    </>
  );
}
