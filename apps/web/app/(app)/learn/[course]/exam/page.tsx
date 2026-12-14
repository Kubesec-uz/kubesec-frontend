import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExamScreen } from "@/components/learn/exam-screen";
import { getExam } from "@/lib/mock/exam";

type Params = Promise<{ course: string }>;

async function load(params: Params) {
  const exam = getExam((await params).course);
  if (!exam) notFound();
  return exam;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: (await load(params)).title };
}

/** Exam.dc.html — /learn/[course]/exam */
export default async function ExamPage({ params }: { params: Params }) {
  return <ExamScreen exam={await load(params)} />;
}
