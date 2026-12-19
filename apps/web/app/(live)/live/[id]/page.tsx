import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getSessionUser } from "@/auth";
import { LiveHeader } from "@/components/live-header";
import { LiveRoom } from "@/components/live/live-room";
import { load, loadOptional } from "@/lib/api";
import { serverTime } from "@/lib/live";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const lesson = await load((api) => api.GET("/api/v1/live/{id}", { params: { path: { id } } }));
  return { title: lesson.title };
}

/** LiveLesson.dc.html and the LiveStates board — /live/[id]; public lessons also for signed-out viewers. */
export default async function LiveLessonPage({ params }: { params: Params }) {
  const { id } = await params;
  const path = { params: { path: { id } } };
  const [t, lesson, user] = await Promise.all([
    getTranslations("live"),
    load((api) => api.GET("/api/v1/live/{id}", path)),
    getSessionUser(),
  ]);
  const watching = lesson.viewer.canWatch && lesson.state === "live";
  const [join, history] = await Promise.all([
    watching ? loadOptional((api) => api.GET("/api/v1/live/{id}/join", path)) : null,
    lesson.viewer.canWatch && lesson.chat
      ? loadOptional((api) =>
          api.GET("/api/v1/live/{id}/chat", { params: { ...path.params, query: { limit: 50 } } }),
        )
      : null,
  ]);
  return (
    <>
      <LiveHeader />
      <main
        aria-label={t("pageLabel")}
        className="mx-auto box-content max-w-[1360px] px-6 pt-4 pb-16"
      >
        <LiveRoom
          serverNow={serverTime()}
          lesson={lesson}
          history={[...(history?.items ?? [])].sort(
            (a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt),
          )}
          signedIn={Boolean(user)}
          join={join}
        />
      </main>
    </>
  );
}
