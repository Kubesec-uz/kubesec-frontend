import { getAccessToken } from "@/auth";
import { isSlug, isUuid } from "@/lib/params";

type Params = Promise<{ slug: string; id: string; attId: string }>;

/**
 * A challenge's file (step 20, backend D-237). The browser cannot send the access token, so this
 * handler asks the API with it and streams the answer on. Whatever the file is, it is sent as a
 * download and never shown by the browser: the type, `Content-Disposition: attachment` and
 * `nosniff` are set here too, not only taken from the API.
 */
export async function GET(_request: Request, { params }: { params: Params }) {
  const { slug, id, attId } = await params;
  if (!isSlug(slug) || !isUuid(id) || !isUuid(attId)) return new Response(null, { status: 404 });
  const token = await getAccessToken();
  if (!token) return new Response(null, { status: 401 });
  const base = process.env.KUBESEC_API_URL || "http://127.0.0.1:8080";
  const answer = await fetch(
    `${base}/api/v1/ctf/events/${slug}/challenges/${id}/attachments/${attId}`,
    { headers: { authorization: `Bearer ${token}` }, cache: "no-store" },
  );
  if (!answer.ok || !answer.body) {
    const status = [403, 404, 409].includes(answer.status) ? 404 : 502;
    return new Response(null, { status });
  }
  const named = answer.headers.get("content-disposition");
  const headers = new Headers({
    "content-type": "application/octet-stream",
    "content-disposition": named?.startsWith("attachment") ? named : "attachment",
    "x-content-type-options": "nosniff",
    "cache-control": "no-store",
  });
  const length = answer.headers.get("content-length");
  if (length) headers.set("content-length", length);
  return new Response(answer.body, { headers });
}
