import type { Schemas } from "@kubesec/api-client";
import {
  Binary,
  Fail,
  id,
  notFound,
  page,
  perUser,
  signedIn,
  type Call,
  type router,
} from "./http.ts";
import { IMAGE_MAX_BYTES, kindOf } from "./pages.ts";
import { sampleImage } from "./reading.ts";

/**
 * The feedback button (step 22) as core-api answers it (backend D-294 to D-297). What a test sends
 * can be asked for at `/e2e/feedback?text=` (`received`). The administrators' list is a sample of
 * its own per administrator, so tests that run together do not see each other's messages.
 */

type Message = Schemas["AdminFeedback"];
type Received = {
  user: string | null;
  page: string;
  screenshot: { type: string; bytes: number } | null;
};

const AT = "2026-12-01T09:00:00Z";
/** The words with which a test asks for a refusal. */
export const FEEDBACK_WORDS = { tooMany: "[KOʻP]", storageOff: "[OMBOR YOʻQ]" };
export const FEEDBACK = {
  markup: id(0x9701),
  visitor: id(0x9702),
  done: id(0x9703),
  lost: id(0x9704),
};
/** A text that would be markup if a page put it in as HTML. */
export const MARKUP_TEXT = `<img src=x onerror="document.title='X'"> <b>qalin</b>\nikkinchi qator`;

const screenshot: NonNullable<Message["screenshot"]> = {
  contentType: "image/png",
  sizeBytes: sampleImage.bytes.length,
  width: 640,
  height: 200,
  available: true,
};
const sender = { id: id(0x7001), displayName: "[ISM FAMILIYA] 1", email: "namuna1@example.test" };
const message = (messageId: string, more: Partial<Message>): Message => ({
  id: messageId,
  text: "[FIKR MATNI]",
  page: "/uz/courses",
  user: null,
  screenshot: null,
  status: "open",
  createdAt: AT,
  doneAt: null,
  doneBy: null,
  ...more,
});

const listOf = perUser(() => [
  message(FEEDBACK.markup, { text: MARKUP_TEXT, user: sender, screenshot }),
  message(FEEDBACK.visitor, { page: "/ru/join/…" }),
  message(FEEDBACK.done, { status: "done", doneAt: AT, doneBy: id(1), user: sender }),
  message(FEEDBACK.lost, { screenshot: { ...screenshot, available: false } }),
]);
const received = new Map<string, Received>();

/** What core-api got with this text, for the tests (not an API route). */
export const feedbackReceived = (text: string) => received.get(text) ?? null;

function messages(call: Call): Message[] {
  const user = signedIn(call);
  if (!user.startsWith("admin")) throw new Fail(403, "forbidden");
  return listOf(user);
}

function one(call: Call): Message {
  const found = messages(call).find((item) => item.id === call.params.id);
  if (!found) throw notFound();
  return found;
}

export function feedback(routes: ReturnType<typeof router>) {
  routes.post("/api/v1/feedback", (call) => {
    const { text, page: from, screenshot: image } = call.body as Schemas["SendFeedback"];
    if (!text.trim() || [...text].length > 2000) throw new Fail(422, "validation");
    // The page sends the path alone; core-api itself would drop the rest.
    if (!/^\/[^?#]*$/.test(from)) throw new Fail(422, "validation");
    let stored: Received["screenshot"] = null;
    if (image) {
      const bytes = Buffer.from(image.data, "base64");
      if (bytes.length > IMAGE_MAX_BYTES) throw new Fail(413, "payload-too-large");
      const type = kindOf(bytes);
      if (!type || type !== image.contentType) {
        throw new Fail(415, "unsupported-media-type", "[FAYL TURI MOS EMAS]");
      }
      stored = { type, bytes: bytes.length };
    }
    if (text.includes(FEEDBACK_WORDS.tooMany)) throw new Fail(429, "rate-limited");
    if (text.includes(FEEDBACK_WORDS.storageOff)) {
      throw new Fail(503, "storage-off", "[RASMSIZ YUBORING]");
    }
    received.set(text, { user: call.user, page: from, screenshot: stored });
  });

  routes.get("/api/v1/admin/feedback", (call) => {
    const status = call.query.get("status");
    const from = call.query.get("sender");
    const q = call.query.get("q")?.toLowerCase();
    return page(
      messages(call).filter(
        (item) =>
          (!status || item.status === status) &&
          (!from || (from === "account") === !!item.user) &&
          (!q || item.text.toLowerCase().includes(q) || item.page.includes(q)),
      ),
    );
  });
  routes.get("/api/v1/admin/feedback/{id}", one);
  routes.patch("/api/v1/admin/feedback/{id}", (call) => {
    const { status } = call.body as Pick<Message, "status">;
    const done = status === "done";
    return Object.assign(one(call), {
      status,
      doneAt: done ? AT : null,
      doneBy: done ? id(1) : null,
    });
  });
  routes.delete("/api/v1/admin/feedback/{id}", (call) => {
    const list = messages(call);
    list.splice(list.indexOf(one(call)), 1);
  });
  routes.get("/api/v1/admin/feedback/{id}/screenshot", (call) => {
    if (!one(call).screenshot?.available) throw notFound();
    return new Binary("image/png", sampleImage.bytes);
  });
}
