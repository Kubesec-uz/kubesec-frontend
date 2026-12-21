import { formatClock } from "@kubesec/api-client/format";
import { Badge, Button, Card, cn, CountUp, Stagger, StatTile } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations, getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { redirect } from "@/i18n/navigation";
import { LearnerHeader } from "@/components/app/learner-header";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { slugParam, uuidParam } from "@/lib/params";
import { examHref, routes } from "@/lib/routes";

type Props = {
  params: Promise<{ course: string }>;
  searchParams: Promise<{ attempt?: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("examResult");
  return { title: t("title") };
}

/** ExamResult.dc.html — /learn/[course]/exam/result?attempt=… */
export default async function ExamResultPage({ params, searchParams }: Props) {
  const [{ course: raw }, { attempt }] = await Promise.all([params, searchParams]);
  const course = slugParam(raw);
  if (!attempt) redirect({ href: examHref(course), locale: await getLocale() });
  const id = uuidParam(attempt);
  const [result, t, f] = await Promise.all([
    load((api) => api.GET("/api/v1/attempts/{id}/result", { params: { path: { id } } })),
    getTranslations("examResult"),
    getLocale().then(formatters),
  ]);
  const { passed } = result;
  const lang = contentLang(result);
  const stats = [
    { key: "correct", value: result.correct },
    { key: "wrong", value: result.wrong },
    { key: "time", value: formatClock(result.durationSeconds) },
    {
      key: "kube",
      value: result.kubeAwarded == null ? t("kubePending") : `+${f.number(result.kubeAwarded)}`,
    },
  ] as const;

  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="result-page-title"
          className="max-w-page mx-auto box-content flex flex-col gap-1.5 px-6 pt-6 pb-8"
        >
          <h1 id="result-page-title" className="font-heading text-32 text-fg m-0 font-bold">
            {t("title")}
          </h1>
          <p lang={lang} className="text-16 text-muted m-0">
            {result.examTitle}
          </p>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-5 px-6 pt-2 pb-16">
        <Card
          asChild
          radius="large"
          className={cn(
            "flex flex-wrap items-center gap-8 p-8",
            passed
              ? "border-line-success bg-gradient-exam-passed"
              : "border-line-warning bg-surface",
          )}
        >
          <section aria-labelledby="result-title">
            <div className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  "font-heading text-60 leading-[normal] font-bold",
                  passed ? "text-green-light" : "text-warning",
                )}
              >
                <CountUp value={result.correct} locale={f.intl} />/{result.total}
              </span>
              <span className="text-13 text-muted">
                {t("passMark", { value: result.passMark })}
              </span>
            </div>
            <div className="flex flex-[1_1_360px] flex-col gap-3">
              <h2 id="result-title" className="font-heading text-28 text-fg m-0 font-bold">
                {t(passed ? "passedTitle" : "failedTitle")}
              </h2>
              <p className="text-16 text-muted m-0">{t(passed ? "passedText" : "failedText")}</p>
              <div className="flex flex-wrap gap-2.5">
                <Button asChild>
                  {passed ? (
                    <Link href={routes.certificates}>{t("certificate")}</Link>
                  ) : (
                    <Link href={examHref(course)}>{t("tryAgain")}</Link>
                  )}
                </Button>
                <Button asChild variant="outline" className="px-[22px] font-normal">
                  <Link href={`${routes.learn}/${course}`}>{t("backToCourse")}</Link>
                </Button>
              </div>
            </div>
          </section>
        </Card>
        <Stagger className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
          {stats.map((stat) => (
            <StatTile
              key={stat.key}
              label={t(`stats.${stat.key}`)}
              value={stat.value}
              className="p-5"
            />
          ))}
        </Stagger>
        <Card asChild radius="xl" className="overflow-hidden">
          <section aria-labelledby="review-title">
            <h2
              id="review-title"
              className="font-heading text-20 text-fg m-0 px-5 py-[18px] font-bold"
            >
              {t("reviewTitle")}
            </h2>
            {/* The answers one by one: each row rises, then its verdict pops in. */}
            <Stagger asChild when="view">
              <ol className="m-0 list-none p-0">
                {result.review.map((row, i) => (
                  <li
                    key={row.questionId}
                    className="border-line flex items-center justify-between gap-3 border-t px-5 py-3.5"
                  >
                    <span className="text-15 text-fg flex gap-3.5">
                      <span aria-hidden="true" className="text-13 text-subtle font-mono">
                        {i + 1}
                      </span>
                      <span lang={lang}>{row.text}</span>
                    </span>
                    <Badge
                      tone={row.correct ? "green" : "danger"}
                      variant="soft"
                      size="md"
                      className="motion-pop [--ks-delay:calc(var(--ks-i,0)_*_var(--stagger)_+_var(--duration-base))]"
                    >
                      {t(row.correct ? "correct" : "wrong")}
                    </Badge>
                  </li>
                ))}
              </ol>
            </Stagger>
          </section>
        </Card>
      </main>
    </>
  );
}
