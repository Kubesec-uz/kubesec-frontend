import { SegmentedNav, SegmentedNavLink } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { getSessionUser } from "@/auth";
import { LearnerHeader } from "@/components/app/learner-header";
import { NoAccessView } from "@/components/no-access-view";
import { Link } from "@/i18n/navigation";
import { isTeacher } from "@/lib/roles";
import { routes } from "@/lib/routes";

/**
 * Whether the signed-in person is a teacher. The `/teach` routes of core-api want the `teacher`
 * role and refuse everyone else, administrators too (backend D-255); the pages ask before they
 * call the API, so the others get the "no access" page and not an error.
 */
export async function teacherSession(): Promise<boolean> {
  return isTeacher(await getSessionUser());
}

/** What a learner, a moderator or an administrator gets on a `/teach` address. */
export async function TeachersOnly() {
  const t = await getTranslations("teach");
  return (
    <>
      <LearnerHeader />
      <NoAccessView
        text={t("onlyTeachers")}
        next={{ href: routes.classes, label: t("toClasses") }}
      />
    </>
  );
}

export type TeachSection = "home" | "content" | "profile";

/**
 * The frame of the teacher's pages (not designed: the hero of the learner's pages with a row of
 * links to the three parts of the area).
 */
export async function TeachShell({
  active,
  title,
  subtitle,
  actions,
  children,
}: {
  active: TeachSection;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const t = await getTranslations("teach");
  const sections: { id: TeachSection; href: string }[] = [
    { id: "home", href: routes.teach },
    { id: "content", href: routes.teachContent },
    { id: "profile", href: routes.teachProfile },
  ];
  return (
    <>
      <div className="bg-app-hero">
        <LearnerHeader />
        <section
          aria-labelledby="teach-title"
          className="max-w-page mx-auto box-content flex flex-col gap-5 px-6 pt-6 pb-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1
                id="teach-title"
                className="font-heading text-32 text-fg m-0 font-bold wrap-anywhere"
              >
                {title}
              </h1>
              {subtitle ? <p className="text-16 text-muted m-0">{subtitle}</p> : null}
            </div>
            {actions}
          </div>
          <SegmentedNav aria-label={t("nav.label")} className="max-w-full self-start">
            {sections.map(({ id, href }) => (
              <SegmentedNavLink key={id} active={id === active}>
                <Link href={href}>{t(`nav.${id}`)}</Link>
              </SegmentedNavLink>
            ))}
          </SegmentedNav>
        </section>
      </div>
      <main className="max-w-page mx-auto box-content flex flex-col gap-8 px-6 pt-4 pb-16">
        {children}
      </main>
    </>
  );
}
