import type { Metadata } from "next";
import { cache } from "react";
import { LearnerHeader } from "@/components/app/learner-header";
import { ExamEntry } from "@/components/learn/exam-entry";
import { load } from "@/lib/api";
import { slugParam } from "@/lib/params";
import { examShell } from "@/lib/mock/shell";
import { mocksEnabled } from "@/lib/mocks";

type Params = Promise<{ course: string }>;

const getExam = cache((raw: string) => {
  const slug = slugParam(raw);
  return load((api) => api.GET("/api/v1/courses/{slug}/exam", { params: { path: { slug } } }));
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: (await getExam((await params).course)).title };
}

/** Exam.dc.html — /learn/[course]/exam, after a start screen with the rules. */
export default async function ExamPage({ params }: { params: Params }) {
  const exam = await getExam((await params).course);
  return (
    <ExamEntry
      exam={exam}
      header={<LearnerHeader />}
      shell={mocksEnabled ? examShell : undefined}
    />
  );
}
