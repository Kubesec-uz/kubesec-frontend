import type { VisualData } from "@kubesec/visual-lesson";
import { AdminPageHeader, Button } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { cache } from "react";
import { Panel } from "@/components/panel";
import { VisualEditor } from "@/components/visual/visual-editor";
import { VisualPreview } from "@/components/visual/visual-preview";
import { load, loadOptional } from "@/lib/api";
import { outlineButton } from "@/lib/buttons";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { isUuid, uuidParam } from "@/lib/params";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ revision?: string }>;
};

/** The visual lesson; an address the API could not parse is the not-found page. */
const loadVisual = cache((raw: string) => {
  const id = uuidParam(raw);
  return load((api) => api.GET("/api/v1/admin/visual-lessons/{id}", { params: { path: { id } } }));
});

const titleOf = (detail: Awaited<ReturnType<typeof loadVisual>>) =>
  (detail.working ?? detail.published)?.data.title.uz || detail.slug;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [detail, t] = await Promise.all([loadVisual(id), getTranslations("visuals")]);
  return { title: t("editor.heading", { title: titleOf(detail) }) };
}

/**
 * /content/visual/[id] — not designed (step 21, D-19.77): the editor of one visual lesson, with
 * its preview and its publishing history. `?revision=<id>` shows an earlier revision under the
 * history, drawn with the player readers get.
 */
export default async function VisualEditorPage({ params, searchParams }: Props) {
  const [{ id }, { revision: revisionId }] = await Promise.all([params, searchParams]);
  const detail = await loadVisual(id);
  const [t, locale, viewed] = await Promise.all([
    getTranslations("visuals"),
    getLocale(),
    revisionId && isUuid(revisionId)
      ? loadOptional((api) =>
          api.GET("/api/v1/admin/visual-lessons/{id}/revisions/{revision}", {
            params: { path: { id: detail.id, revision: revisionId } },
          }),
        )
      : null,
  ]);
  const f = formatsFor(locale);

  return (
    <>
      <AdminPageHeader
        title={t("editor.heading", { title: titleOf(detail) })}
        subtitle={<span className="font-mono">{detail.slug}</span>}
        actions={
          <Button asChild {...outlineButton}>
            <Link href={routes.visualLessons}>{t("editor.back")}</Link>
          </Button>
        }
      />
      <VisualEditor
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
            <VisualPreview
              slug={detail.slug}
              data={viewed.data as unknown as VisualData}
              language="uz"
              note={t("history.revision", { number: viewed.number ?? 0 })}
            />
          </div>
          <Button asChild {...outlineButton} className="self-start px-[22px]">
            <Link href={routes.visualLesson(detail.id)}>{t("history.close")}</Link>
          </Button>
        </Panel>
      ) : null}
    </>
  );
}
