import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LabScreen } from "@/components/learn/lab-screen";
import { getLab } from "@/lib/mock/lab";

type Params = Promise<{ course: string; lab: string }>;

async function load(params: Params) {
  const { course, lab: slug } = await params;
  const lab = getLab(course, slug);
  if (!lab) notFound();
  return lab;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const lab = await load(params);
  return { title: lab.name };
}

/** Lab.dc.html — /learn/[course]/lab/[lab] */
export default async function LabPage({ params }: { params: Params }) {
  return <LabScreen lab={await load(params)} />;
}
