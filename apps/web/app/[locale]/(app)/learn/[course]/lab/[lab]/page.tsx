import { isApiError } from "@kubesec/api-client";
import { FocusHeader, LogoMark } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cache } from "react";
import { getSessionUser } from "@/auth";
import { ConfirmEmail } from "@/components/auth/confirm-email";
import { LabWorkspace } from "@/components/labs/lab-workspace";
import { load } from "@/lib/api";
import { contentLang } from "@/lib/content-lang";
import { getLearnCourse } from "@/lib/course";
import { slugParam } from "@/lib/params";
import { routes } from "@/lib/routes";

type Params = Promise<{ course: string; lab: string }>;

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
    // The lab of the lesson, when its template has a published version (with the live session).
    const cards = await load((api) =>
      api.GET("/api/v1/lessons/{id}/labs", { params: { path: { id: content.lessonId } } }),
    );
    return { course, lab: content, card: cards[0] ?? null };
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

/** Lab.dc.html and LabStates.dc.html — /learn/[course]/lab/[lab] */
export default async function LabPage({ params }: { params: Params }) {
  const { course: courseSlug, lab: labSlug } = await params;
  const [found, user, t] = await Promise.all([
    getLab(courseSlug, labSlug),
    getSessionUser(),
    getTranslations("lab"),
  ]);
  if (!found) return <EmailNeeded course={courseSlug} />;
  const { lab, card } = found;
  const courseHref = `${routes.learn}/${lab.courseSlug}`;
  const lang = contentLang(card ?? lab);
  return (
    <LabWorkspace
      key={card?.session?.id ?? "new"}
      lab={{
        templateId: card?.templateId ?? lab.template ?? "",
        lessonId: lab.lessonId,
        name: card?.templateId ?? lab.slug,
        title: card?.title ?? lab.title,
        description: card?.description ?? lab.description,
        kind: card?.kind ?? "k8s",
        ttlMinutes: card?.ttlMinutes ?? 0,
        tasks: card?.tasks ?? [],
        maxPoints: card?.maxPoints ?? 0,
        passPoints: card?.passPoints ?? 0,
        hints: card?.session?.hints ?? (lab.hint ? [lab.hint] : []),
        passed: card?.passed ?? false,
        lang,
      }}
      initial={card?.session ?? null}
      ready={Boolean(card)}
      crumbs={[
        { label: lab.courseCode, href: courseHref },
        { label: <span lang={lang}>{lab.name}</span> },
      ]}
      back={{ href: courseHref, label: t("backToCourse") }}
      files={lab.files}
      email={user?.email}
    />
  );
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
