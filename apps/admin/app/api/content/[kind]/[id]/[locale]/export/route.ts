import { isLocale } from "@/i18n/config";
import { api } from "@/lib/api";
import { isUuid } from "@/lib/params";

/**
 * A lesson's or docs page's text in one language as a Markdown file with front matter (step 21
 * contract, 5). Passes the API's answer on: the browser has no access token for core-api.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ kind: string; id: string; locale: string }> },
) {
  const { kind, id, locale } = await params;
  if ((kind !== "lessons" && kind !== "docs") || !isUuid(id) || !isLocale(locale)) {
    return new Response(null, { status: 404 });
  }
  const { data, response } = await (
    await api()
  ).GET("/api/v1/admin/content/{kind}/{id}/{locale}/export", {
    params: { path: { kind, id, locale } },
    parseAs: "stream",
  });
  if (!response.ok) return new Response(null, { status: response.status });
  return new Response(data, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      // Always a download, under a name that says what and in which language.
      "content-disposition":
        response.headers.get("content-disposition") ??
        `attachment; filename="${kind === "lessons" ? "lesson" : "doc"}-${id}.${locale}.md"`,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
