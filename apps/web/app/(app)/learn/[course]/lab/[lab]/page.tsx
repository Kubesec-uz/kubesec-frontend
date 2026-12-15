import type { Metadata } from "next";
import { cache } from "react";
import { LabScreen } from "@/components/learn/lab-screen";
import { load } from "@/lib/api";
import { getLearnCourse } from "@/lib/course";
import { labShell } from "@/lib/mock/shell";
import { mocksEnabled } from "@/lib/mocks";

type Params = Promise<{ course: string; lab: string }>;

const getLab = cache(async (slug: string, lab: string) => {
  // First the course: a learner who is not enrolled is sent to its page.
  const course = await getLearnCourse(slug);
  const content = await load((api) =>
    api.GET("/api/v1/courses/{slug}/labs/{lab_slug}", {
      params: { path: { slug, lab_slug: lab } },
    }),
  );
  return { course, lab: content };
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { course, lab } = await params;
  return { title: (await getLab(course, lab)).lab.name };
}

/** Lab.dc.html — /learn/[course]/lab/[lab] */
export default async function LabPage({ params }: { params: Params }) {
  const { course: courseSlug, lab: labSlug } = await params;
  const { course, lab } = await getLab(courseSlug, labSlug);
  const item = course.modules.flatMap(({ items }) => items).find(({ id }) => id === lab.lessonId);
  return (
    <LabScreen
      lab={lab}
      state={item?.done ? "done" : item?.pending ? "pending" : "open"}
      shell={mocksEnabled ? labShell : undefined}
    />
  );
}
