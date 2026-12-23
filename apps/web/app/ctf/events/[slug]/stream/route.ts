import { getAccessToken } from "@/auth";
import { isSlug } from "@/lib/params";

/**
 * A CTF event's nudges (step 20 contract 3.7), the way a lab session's events come (D-123):
 * EventSource cannot send the access token, which stays on the server, so this handler asks
 * core-api with it and passes the stream on unbuffered. A nudge only says that the scoreboard or
 * the event changed; the page then reads again. Closing the page aborts the request to core-api;
 * EventSource reconnects by itself, through here, with a fresh token.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSlug(slug)) return new Response(null, { status: 404 });
  const token = await getAccessToken();
  if (!token) return new Response(null, { status: 401 });
  const base = process.env.KUBESEC_API_URL || "http://127.0.0.1:8080";
  let answer: Response;
  try {
    answer = await fetch(`${base}/api/v1/ctf/events/${slug}/stream`, {
      headers: { authorization: `Bearer ${token}`, accept: "text/event-stream" },
      cache: "no-store",
      signal: request.signal,
    });
  } catch {
    return new Response(null, { status: 502 });
  }
  if (!answer.ok || !answer.body) {
    const status = [401, 403, 404].includes(answer.status) ? answer.status : 502;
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
