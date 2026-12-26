import type { VisualData } from "@kubesec/visual-lesson";
import { Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { cache } from "react";
import { Panel } from "@/components/teach/panel";
import { TeachersOnly, TeachShell, teacherSession } from "@/components/teach/teach-shell";
import { TeacherVisualEditor, TeacherVisualPreview } from "@/components/teach/visual-editor";
import { Link } from "@/i18n/navigation";
import { load, loadOptional } from "@/lib/api";
import { CONTENT_LANG } from "@/lib/content-lang";
import { formatters } from "@/lib/format";
import { isUuid, uuidParam } from "@/lib/params";
import { routes } from "@/lib/routes";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ revision?: string }>;
};

/** The teacher's visual lesson; a bad id or somebody else's lesson is the not-found page. */
const loadVisual = cache((raw: string) => {
  const id = uuidParam(raw);
  return load((api) => api.GET("/api/v1/teach/visual-lessons/{id}", { params: { path: { id } } }));
});

const titleOf = (detail: Awaited<ReturnType<typeof loadVisual>>) =>
  (detail.working ?? detail.published)?.data.title.uz || detail.slug;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTranslations("visualEditor.editor");
  // Not a teacher: the page says so, and the API would answer 403 here.
  if (!(await teacherSession())) return { title: t("heading", { title: "" }).trim() };
  const detail = await loadVisual((await params).id);
  return { title: t("heading", { title: titleOf(detail) }) };
}

/**
 * /teach/content/visual/[id]: one of the teacher's visual lessons in the shared editor
 * (`@kubesec/visual-editor`, D-19.84 and D-19.85), with its preview and its history.
 * `?revision=<id>` shows an earlier revision under the history, drawn with the reader's player.
 */
export default async function TeacherVisualPage({ params, searchParams }: Props) {
  if (!(await teacherSession())) return <TeachersOnly />;
  const [{ id }, { revision: revisionId }] = await Promise.all([params, searchParams]);
  const detail = await loadVisual(id);
  const [t, te, f, viewed] = await Promise.all([
    getTranslations("visualEditor"),
    getTranslations("teach.editor"),
    getLocale().then(formatters),
    revisionId && isUuid(revisionId)
      ? loadOptional((api) =>
          api.GET("/api/v1/teach/visual-lessons/{id}/revisions/{revision}", {
            params: { path: { id: detail.id, revision: revisionId } },
          }),
        )
      : null,
  ]);

  return (
    <TeachShell
      active="content"
      title={<span lang={CONTENT_LANG}>{titleOf(detail)}</span>}
      subtitle={
        <>
          <Link href={routes.teachContent} className="hover:text-fg touch-target">
            {te("back")}
          </Link>
          {" · "}
          <span className="font-mono" data-i18n-skip="">
            {detail.slug}
          </span>
        </>
      }
    >
      <TeacherVisualEditor
        // Another visual lesson is another form.
        key={detail.id}
        id={detail.id}
        slug={detail.slug}
        working={detail.working ?? null}
        published={detail.published ?? null}
        revisions={detail.revisions.map((revision) => ({
          id: revision.id,
          number: revision.number,
          state: revision.state,
          publishedAt: f.dateTime(revision.publishedAt),
        }))}
        viewedId={viewed?.id ?? null}
      />
      {viewed ? (
        <Panel
          id="revision"
          title={t("history.viewing", {
            number: viewed.number ?? 0,
            date: viewed.publishedAt ? f.dateTime(viewed.publishedAt) : "—",
          })}
          className="scroll-mt-20"
        >
          <div className="border-line-strong bg-base rounded-lg border p-3 sm:p-5" data-revision>
            <TeacherVisualPreview
              slug={detail.slug}
              data={viewed.data as unknown as VisualData}
              language="uz"
              note={t("history.revision", { number: viewed.number ?? 0 })}
              named={t("history.revision", { number: viewed.number ?? 0 })}
            />
          </div>
          <Button asChild variant="outline" size="md" className="self-start">
            <Link href={routes.teachVisual(detail.id)}>{t("history.close")}</Link>
          </Button>
        </Panel>
      ) : null}
    </TeachShell>
  );
}
