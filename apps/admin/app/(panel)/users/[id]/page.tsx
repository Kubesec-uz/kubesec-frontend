import { AdminPageHeader, Badge, Button, Field, Select, StatTile } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { cache } from "react";
import { asContent, Content, contentLang } from "@/components/content";
import { Facts } from "@/components/facts";
import { Panel, PanelRow } from "@/components/panel";
import { PaymentsTable } from "@/components/payments/payments-table";
import {
  CompleteLessonForm,
  RolesForm,
  TeacherPageControl,
  UserActions,
} from "@/components/users/user-actions";
import { load, loadAllCourses, loadCourse } from "@/lib/api";
import { isUuid, uuidParam } from "@/lib/params";
import { outlineButton } from "@/lib/buttons";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { planTone, userStatusTone } from "@/lib/tones";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ invite?: string; course?: string }>;
};

const getUser = cache((raw: string) => {
  const id = uuidParam(raw);
  return load((api) => api.GET("/api/v1/admin/users/{id}", { params: { path: { id } } }));
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getUser((await params).id)).displayName };
}

/** /users/[id] — not designed: built from the admin panels and tables. */
export default async function UserPage({ params, searchParams }: Props) {
  const id = uuidParam((await params).id);
  const { invite, course: courseId } = await searchParams;
  const [user, courses, course, t, tu, locale] = await Promise.all([
    getUser(id),
    loadAllCourses(),
    // A course id that cannot be one is ignored: the user's page still opens.
    courseId && isUuid(courseId) ? loadCourse(courseId) : null,
    getTranslations("user"),
    getTranslations("users"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const { identity, learning } = user;
  const yes = (value: boolean) => (
    <Badge tone={value ? "green" : "muted"}>{t(value ? "yes" : "no")}</Badge>
  );

  return (
    <>
      <AdminPageHeader
        title={<Content of={user}>{user.displayName}</Content>}
        subtitle={user.email}
        actions={
          <>
            <Badge tone={planTone[user.plan]}>{tu(`plan.${user.plan}`)}</Badge>
            <Badge tone={userStatusTone[user.status]}>{tu(`status.${user.status}`)}</Badge>
          </>
        }
      />
      {invite === "sent" || invite === "failed" ? (
        <p
          role="status"
          className={`text-15 m-0 ${invite === "sent" ? "text-green-light" : "text-warning"}`}
        >
          {t(invite === "sent" ? "created" : "createdNoMail")}
        </p>
      ) : null}
      <UserActions user={user} />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3.5">
        <StatTile label={t("stats.courses")} value={learning.courses} />
        <StatTile label={t("stats.completed")} value={learning.coursesCompleted} />
        <StatTile label={t("stats.labs")} value={learning.labsCompleted} />
      </div>
      <div className="flex flex-wrap items-start gap-[18px]">
        <Panel id="profile" title={t("profile")} className="box-content min-w-0 flex-[1_1_360px]">
          <Facts
            rows={[
              { label: t("headline"), value: asContent(user.headline, user) },
              { label: t("city"), value: asContent(user.city, user) },
              { label: t("registered"), value: f.date(user.registeredAt) },
              ...(user.invitedAt
                ? [{ label: t("invitedAt"), value: f.dateTime(user.invitedAt) }]
                : []),
              ...(user.blockedAt
                ? [
                    { label: t("blockedAt"), value: f.dateTime(user.blockedAt) },
                    { label: t("blockedReason"), value: asContent(user.blockedReason, user) },
                  ]
                : []),
            ]}
          />
        </Panel>
        <Panel id="identity" title={t("identity")} className="box-content min-w-0 flex-[1_1_360px]">
          {identity ? (
            <>
              <Facts
                rows={[
                  { label: t("emailVerified"), value: yes(identity.emailVerified) },
                  { label: t("twoFactor"), value: yes(identity.twoFactor) },
                ]}
              />
              <RolesForm id={user.id} roles={identity.roles} />
              <h3 className="text-15 text-fg m-0 font-semibold">{t("sessions")}</h3>
              {identity.sessions.length === 0 ? (
                <p className="text-14 text-subtle m-0">{t("noSessions")}</p>
              ) : (
                identity.sessions.map((session, i) => (
                  <PanelRow key={i}>
                    <span className="font-mono">{session.ipAddress ?? "—"}</span>
                    <span className="text-14 text-subtle text-right">
                      {f.dateTime(session.lastAccessAt)}
                    </span>
                  </PanelRow>
                ))
              )}
            </>
          ) : (
            <p className="text-15 text-warning m-0">{t("noIdentity")}</p>
          )}
        </Panel>
      </div>
      {identity?.roles.includes("teacher") ? (
        <Panel id="teacher-page" title={t("teacherPage.title")}>
          <p className="text-14 text-muted m-0">{t("teacherPage.text")}</p>
          <TeacherPageControl id={user.id} name={user.displayName} />
        </Panel>
      ) : null}
      <Panel id="override" title={t("override.heading")}>
        <p className="text-14 text-muted m-0">{t("override.hint")}</p>
        <form action={routes.user(user.id)} className="flex flex-wrap items-end gap-2.5">
          <Field label={t("override.course")} className="min-w-0 flex-[1_1_260px]">
            <Select key={courseId} size="md" name="course" defaultValue={courseId}>
              {courses.map((item) => (
                <option key={item.id} value={item.id} lang={contentLang(item)}>
                  {item.title}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit" {...outlineButton}>
            {t("override.show")}
          </Button>
        </form>
        {course ? (
          <CompleteLessonForm key={course.id} id={user.id} modules={course.modules} />
        ) : null}
      </Panel>
      {user.payments.length > 0 ? <PaymentsTable payments={user.payments} /> : null}
    </>
  );
}
