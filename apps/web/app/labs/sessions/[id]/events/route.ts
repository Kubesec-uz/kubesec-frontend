import { getAccessToken } from "@/auth";
import { isUuid } from "@/lib/params";

/**
 * A lab session's event stream (D-123). EventSource cannot send the access token, which stays on
 * the server anyway: this handler asks core-api with it and passes the stream on unbuffered.
 * Closing the page aborts the request to core-api. EventSource reconnects by itself and then
 * comes through here again, with a fresh token; core-api starts a reconnect with a snapshot.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new Response(null, { status: 404 });
  const token = await getAccessToken();
  if (!token) return new Response(null, { status: 401 });
  const base = process.env.KUBESEC_API_URL || "http://127.0.0.1:8080";
  let answer: Response;
  try {
    answer = await fetch(`${base}/api/v1/labs/sessions/${id}/events`, {
      headers: { authorization: `Bearer ${token}`, accept: "text/event-stream" },
      cache: "no-store",
      signal: request.signal,
    });
  } catch {
    return new Response(null, { status: 502 });
  }
  if (!answer.ok || !answer.body) {
    const status = [401, 404].includes(answer.status) ? answer.status : 502;
    return new Response(null, { status });
  }
  return new Response(answer.body, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      // no-transform: the server's compression would buffer the stream.
      "cache-control": "no-cache, no-store, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
