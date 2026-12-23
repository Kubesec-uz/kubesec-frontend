import { revalidatePath } from "next/cache";
import { getAccessToken, getSessionUser } from "@/auth";
import { CTF_LIMITS } from "@/lib/ctf";
import { isUuid } from "@/lib/params";

/** core-api gives a request 15 seconds (backend D-237); a little longer here, so its 504 arrives. */
const TIMEOUT_MS = 20_000;

const refuse = (status: number, code: string) => Response.json({ code }, { status });

/**
 * The request comes from this app's own pages: its `Origin` names the host it was sent to, as
 * Next.js checks for Server Actions. A form or script on another site cannot pass this, and the
 * session cookie is not sent with its request anyway (SameSite=Lax).
 */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * Adds a file to a CTF challenge (step 20, D-19.61). A Server Action would buffer the file and
 * is limited to 3 MB in this app, so the browser sends the raw body here and it is streamed on
 * to core-api with the administrator's token, which never reaches the browser. Refused before
 * anything is read: another origin, no administrator's session, a declared length over 20 MiB.
 * core-api checks the rights and the real size again and writes the audit row.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!sameOrigin(request)) return refuse(403, "forbidden");
  const user = await getSessionUser();
  const token = user ? await getAccessToken() : null;
  if (!user || !token) return refuse(401, "unauthorized");
  const role = process.env.AUTH_ADMIN_ROLE;
  if (role && !user.roles.includes(role)) return refuse(403, "forbidden");
  const name = new URL(request.url).searchParams.get("name")?.trim() ?? "";
  if (!isUuid(id) || !name || name.length > 200 || /[/\\\u0000-\u001f]/.test(name)) {
    return refuse(422, "validation");
  }
  const length = Number(request.headers.get("content-length"));
  if (!request.body || !Number.isInteger(length) || length <= 0) return refuse(411, "validation");
  if (length > CTF_LIMITS.attachmentBytes) return refuse(413, "payload-too-large");

  const base = process.env.KUBESEC_API_URL || "http://127.0.0.1:8080";
  let answer: Response;
  try {
    answer = await fetch(
      `${base}/api/v1/admin/ctf/challenges/${id}/attachments?name=${encodeURIComponent(name)}`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          accept: "application/json",
          "accept-language": request.headers.get("accept-language") ?? "",
          "content-type": "application/octet-stream",
          "content-length": String(length),
        },
        body: request.body,
        // A stream as the body: Node's fetch asks for this.
        duplex: "half",
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      } as RequestInit,
    );
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return timedOut ? refuse(504, "timeout") : refuse(502, "unreachable");
  }
  if (answer.ok) {
    revalidatePath("/", "layout");
    return Response.json({ ok: true }, { status: 201 });
  }
  // The problem's code and text, never anything else of the API's answer.
  const problem = (await answer.json().catch(() => null)) as {
    code?: unknown;
    detail?: unknown;
  } | null;
  return Response.json(
    {
      code: typeof problem?.code === "string" ? problem.code : "unknown",
      detail: typeof problem?.detail === "string" ? problem.detail : undefined,
    },
    { status: answer.status },
  );
}
