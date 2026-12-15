import { redirect } from "next/navigation";
import { getLearnCourse, nextItem } from "@/lib/course";
import { learnItemHref, routes } from "@/lib/routes";

/** /learn/[course] opens the lesson to continue with. */
export default async function ContinueCourse({ params }: { params: Promise<{ course: string }> }) {
  const course = await getLearnCourse((await params).course);
  const item = nextItem(course);
  redirect(item ? learnItemHref(course.slug, item) : `${routes.courses}/${course.slug}`);
}
