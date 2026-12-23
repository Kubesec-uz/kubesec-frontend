import { isUuid } from "@/lib/params";

/**
 * An image of an editable page (step 20). core-api serves uploads without a session
 * (`GET /api/v1/media/{id}`), but the browser only reaches this app, so the bytes are passed on,
 * unbuffered. An upload never changes (a new file is a new id), hence the year of caching; the
 * type is the one core-api read from the file itself and is never sniffed.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const base = process.env.KUBESEC_API_URL || "http://127.0.0.1:8080";
  const answer = await fetch(`${base}/api/v1/media/${id}`, { cache: "no-store" }).catch(() => null);
  const type = answer?.headers.get("content-type") ?? "";
  if (!answer?.ok || !answer.body || !/^image\/(png|jpeg|webp)$/.test(type)) {
    return new Response(null, { status: answer?.status === 404 ? 404 : 502 });
  }
  return new Response(answer.body, {
    headers: {
      "content-type": type,
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'",
    },
  });
}
