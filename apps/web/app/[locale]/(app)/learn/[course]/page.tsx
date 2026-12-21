import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getLearnCourse, nextItem } from "@/lib/course";
import { learnItemHref, routes } from "@/lib/routes";

/** /learn/[course] opens the lesson to continue with. */
export default async function ContinueCourse({ params }: { params: Promise<{ course: string }> }) {
  const course = await getLearnCourse((await params).course);
  const item = nextItem(course);
  redirect({
    href: item ? learnItemHref(course.slug, item) : `${routes.courses}/${course.slug}`,
    locale: await getLocale(),
  });
}
