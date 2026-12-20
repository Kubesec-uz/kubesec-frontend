import { isApiError } from "@kubesec/api-client";
import { FocusHeader, LogoMark } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { cache } from "react";
import { getSessionUser } from "@/auth";
import { ConfirmEmail } from "@/components/auth/confirm-email";
import { LabScreen } from "@/components/learn/lab-screen";
import { load } from "@/lib/api";
import { slugParam } from "@/lib/params";
import { getLearnCourse } from "@/lib/course";
import { labShell } from "@/lib/mock/shell";
import { mocksEnabled } from "@/lib/mocks";
import { routes } from "@/lib/routes";

type Params = Promise<{ course: string; lab: string }>;
type Search = Promise<{ labSeconds?: string }>;

/** `null`: the learner has not confirmed their e-mail yet, and labs need that. */
const getLab = cache(async (slug: string, lab: string) => {
  // First the course: a learner who is not enrolled is sent to its page.
  const course = await getLearnCourse(slug);
  const labSlug = slugParam(lab);
  try {
    const content = await load((api) =>
      api.GET("/api/v1/courses/{slug}/labs/{lab_slug}", {
        params: { path: { slug: course.slug, lab_slug: labSlug } },
      }),
    );
    return { course, lab: content };
  } catch (error) {
    if (isApiError(error) && error.code === "email-unverified") return null;
    throw error;
  }
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { course, lab } = await params;
  const found = await getLab(course, lab);
  if (found) return { title: found.lab.name };
  const t = await getTranslations("confirmEmail");
  return { title: t("title.lab") };
}

/** Lab.dc.html — /learn/[course]/lab/[lab] */
export default async function LabPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { course: courseSlug, lab: labSlug } = await params;
  const found = await getLab(courseSlug, labSlug);
  if (!found) return <EmailNeeded course={courseSlug} />;
  const { course, lab } = found;
  const item = course.modules.flatMap(({ items }) => items).find(({ id }) => id === lab.lessonId);
  return (
    <LabScreen
      lab={lab}
      state={item?.done ? "done" : item?.pending ? "pending" : "open"}
      shell={mocksEnabled ? labShell : undefined}
      // The sample session's time left, shortened for tests and recordings (mocks only).
      seconds={mocksEnabled ? sampleSeconds((await searchParams).labSeconds) : undefined}
    />
  );
}

function sampleSeconds(value: string | undefined): number | undefined {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 ? seconds : undefined;
}

/** Labs start only for a confirmed e-mail: the notice with the "send again" button. */
async function EmailNeeded({ course }: { course: string }) {
  const [user, t, tc] = await Promise.all([
    getSessionUser(),
    getTranslations("confirmEmail"),
    getTranslations("common"),
  ]);
  return (
    <div className="flex min-h-screen flex-col">
      <FocusHeader
        start={
          <div className="flex flex-wrap items-center gap-4">
            <Link href={routes.home} aria-label={tc("home")} className="flex">
              <LogoMark />
            </Link>
            <Link
              href={`${routes.learn}/${course}`}
              className="text-14 text-subtle hover:text-body flex min-h-11 items-center"
            >
              {t("backToCourse")}
            </Link>
          </div>
        }
      />
      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px]">
          <ConfirmEmail email={user?.email} reason="lab" />
        </div>
      </main>
    </div>
  );
}
