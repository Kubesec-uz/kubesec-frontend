import { Badge, Button, Card, StatTile } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LearnerHeader } from "@/components/app/learner-header";
import { getExamResult } from "@/lib/mock/exam";
import { routes } from "@/lib/navigation";

type Params = Promise<{ course: string }>;

async function load(params: Params) {
  const result = getExamResult((await params).course);
  if (!result) notFound();
  return result;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("examResult");
  return { title: t("title") };
}

/** ExamResult.dc.html — /learn/[course]/exam/result */
export default async function ExamResultPage({ params }: { params: Params }) {
  const [result, t] = await Promise.all([load(params), getTranslations("examResult")]);
  const stats = [
    { key: "correct", value: result.stats.correct },
    { key: "wrong", value: result.stats.wrong },
    { key: "time", value: result.stats.time },
    { key: "kube", value: result.stats.kube },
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
          <p className="text-16 text-muted m-0">{result.title}</p>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-5 px-6 pt-2 pb-16">
        <Card
          asChild
          radius="large"
          className="border-line-success bg-gradient-exam-passed flex flex-wrap items-center gap-8 p-8"
        >
          <section aria-labelledby="result-title">
            <div className="flex flex-col items-center gap-1">
              <span className="font-heading text-green-light text-60 leading-[normal] font-bold">
                {result.score}
              </span>
              <span className="text-13 text-muted">
                {t("passMark", { value: result.passMark })}
              </span>
            </div>
            <div className="flex flex-[1_1_360px] flex-col gap-3">
              <h2 id="result-title" className="font-heading text-28 text-fg m-0 font-bold">
                {t("passedTitle")}
              </h2>
              <p className="text-16 text-muted m-0">{t("passedText")}</p>
              <div className="flex flex-wrap gap-2.5">
                <Button asChild>
                  <Link href={routes.certificates}>{t("certificate")}</Link>
                </Button>
                <Button asChild variant="outline" className="px-[22px] font-normal">
                  <Link href={`${routes.courses}/${result.course}`}>{t("backToCourse")}</Link>
                </Button>
              </div>
            </div>
          </section>
        </Card>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
          {stats.map((stat) => (
            <StatTile
              key={stat.key}
              label={t(`stats.${stat.key}`)}
              value={stat.value}
              className="p-5"
            />
          ))}
        </div>
        <Card asChild radius="xl" className="overflow-hidden">
          <section aria-labelledby="review-title">
            <h2
              id="review-title"
              className="font-heading text-20 text-fg m-0 px-5 py-[18px] font-bold"
            >
              {t("reviewTitle")}
            </h2>
            <ol className="m-0 list-none p-0">
              {result.review.map((row, i) => (
                <li
                  key={row.question}
                  className="border-line flex items-center justify-between gap-3 border-t px-5 py-3.5"
                >
                  <span className="text-15 text-fg flex gap-3.5">
                    <span aria-hidden="true" className="text-13 text-subtle font-mono">
                      {i + 1}
                    </span>
                    {row.question}
                  </span>
                  <Badge tone={row.correct ? "green" : "danger"} variant="soft" size="md">
                    {t(row.correct ? "correct" : "wrong")}
                  </Badge>
                </li>
              ))}
            </ol>
          </section>
        </Card>
      </main>
    </>
  );
}
