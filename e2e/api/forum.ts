import type { Schemas } from "@kubesec/api-client";
import { lessons } from "./course.ts";
import { rolesOf } from "./oidc.ts";
import { Fail, id, notFound, page, perUser, signedIn, type Call, type router } from "./http.ts";

/**
 * The forum and the comments (core-api's community module, D-43 and D-117). What a test adds or
 * hides is kept per signed-in user; signed-out callers see the seeded forum. 25 threads, so the
 * forum has a second page (the web app shows 20). A signed-in user also has a reply and a question
 * of their own that a moderator hid: core-api still gives those to their author, marked hidden.
 */

const AUTHOR = "[FOYDALANUVCHI]";

type Thread = Schemas["ThreadDetail"];

const designed: Thread[] = [
  [1, "NetworkPolicy ishlamayapti: CNI qoʻllab-quvvatlaydimi?", "networkpolicy"],
  [2, "Trivy natijalarini GitLab CIʼda qanday bloklash mumkin?", "supply-chain"],
  [3, "CKS imtihoniga tayyorgarlik tajribasi", "cks"],
].map(([n, title, tag]) => ({
  id: id(0x310 + Number(n)),
  title: String(title),
  tag: String(tag),
  body: "[Savol matni]\nIkkinchi qator.",
  authorName: AUTHOR,
  createdAt: "2026-12-01T09:00:00Z",
  replies: 0,
  hidden: false,
}));

/** Older threads, for the second page. */
const older: Thread[] = Array.from({ length: 22 }, (_, i) => ({
  id: id(0x330 + i),
  title: `[Eski savol ${i + 1}]`,
  tag: "arxiv",
  body: "[Savol matni]",
  authorName: AUTHOR,
  createdAt: `2026-11-${String(28 - i).padStart(2, "0")}T09:00:00Z`,
  replies: 0,
  hidden: false,
}));

/** The signed-in user's question that a moderator hid: only they open it. */
export const OWN_HIDDEN_THREAD = id(0x320);
const ownHiddenThread: Thread = {
  id: OWN_HIDDEN_THREAD,
  title: "Mening yashirilgan savolim",
  tag: "cks",
  body: "[Savol matni]",
  authorName: "Aziza Namuna",
  createdAt: "2026-12-02T09:00:00Z",
  replies: 0,
  hidden: true,
};

const reply = (n: number, text: string): Schemas["Comment"] => ({
  id: id(0x700 + n),
  authorName: AUTHOR,
  createdAt: `2026-12-0${2 + (n % 3)}T09:00:00Z`,
  text,
  hidden: false,
});

/**
 * Comments by target: the threads have 1, 2 and 3 replies, and the second one also the signed-in
 * user's hidden reply; any article, doc or lesson has one comment.
 */
const seeded = (target: string, signedIn: boolean): Schemas["Comment"][] => {
  if (target.startsWith("lesson:")) {
    const n = lessons.findIndex((lesson) => `lesson:${lesson.id}` === target);
    return n < 0 ? [] : [{ ...reply(0, "[Dars haqida izoh]"), id: id(0x6100 + n) }];
  }
  if (!target.startsWith("thread:")) return [{ ...reply(0, "[Izoh matni]"), id: id(0x601) }];
  const n = designed.findIndex((thread) => `thread:${thread.id}` === target) + 1;
  const replies = Array.from({ length: n }, (_, i) =>
    reply(n * 10 + i, i === 0 ? "Calico va Cilium qoʻllab-quvvatlaydi, Flannel yoʻq." : "[Javob]"),
  );
  if (signedIn && n === 2) {
    replies.push({
      ...reply(0xf0, "[Yashirilgan javobim]"),
      authorName: "Aziza Namuna",
      hidden: true,
    });
  }
  return replies;
};

const fresh = (signedIn: boolean) => ({
  signedIn,
  threads: [...designed, ...older, ...(signedIn ? [ownHiddenThread] : [])],
  comments: new Map<string, Schemas["Comment"][]>(),
  hidden: new Set<string>(),
  /** Threads and comments this user added, for their ids. */
  added: 0,
});
const forumOf = perUser(() => fresh(true));
/** The seeded forum, as signed-out callers see it. */
const everyone = fresh(false);
const stateOf = ({ user }: Call) => (user ? forumOf(user) : everyone);
type Forum = ReturnType<typeof fresh>;

const commentsOf = (forum: Forum, target: string) => {
  const known = forum.comments.get(target);
  if (known) return known;
  const created = seeded(target, forum.signedIn);
  forum.comments.set(target, created);
  return created;
};
const isHidden = (forum: Forum, item: { id: string; hidden: boolean }) =>
  item.hidden || forum.hidden.has(item.id);
const visible = (forum: Forum, target: string) =>
  commentsOf(forum, target).filter((comment) => !isHidden(forum, comment));

/** A thread; a hidden one only for its author (the seeded one of a signed-in user). */
const threadOf = (forum: Forum, threadId: string, { forAuthor = false } = {}): Thread => {
  const thread = forum.threads.find((item) => item.id === threadId);
  if (!thread || forum.hidden.has(thread.id) || (thread.hidden && !forAuthor)) throw notFound();
  return { ...thread, replies: visible(forum, `thread:${thread.id}`).length };
};

/** The one lesson that the fixture teacher's class has: they may hide its comments (D-117). */
export const TEACHERS_LESSON = lessons[0]?.id ?? "";

/** Moderators and administrators hide anything; a teacher only comments on their class's lesson. */
const mayHide = (roles: string[], target: string | null) =>
  roles.includes("moderator") ||
  roles.includes("kubesec-admin") ||
  (roles.includes("teacher") && target === `lesson:${TEACHERS_LESSON}`);

/** The caller's forum, after checking that they hide `target` (null: a thread); 403 as core-api. */
function moderating(call: Call, target: string | null) {
  if (!mayHide(rolesOf(signedIn(call)), target)) throw new Fail(403, "forbidden");
  return stateOf(call);
}

export function forum({ get, post }: ReturnType<typeof router>) {
  get("/api/v1/threads", (call) => {
    const forum = stateOf(call);
    const tag = call.query.get("tag");
    // The tests' way to an API that does not answer: the forum tab shows its error state.
    if (tag === "xato") throw new Fail(503, "unavailable");
    const all = forum.threads
      .filter((thread) => !isHidden(forum, thread) && (!tag || thread.tag === tag))
      .map(({ body: _body, ...card }) => ({
        ...card,
        replies: visible(forum, `thread:${card.id}`).length,
      }));
    const from = Number(call.query.get("cursor") ?? 0);
    const limit = Number(call.query.get("limit") ?? 20);
    const next = from + limit < all.length ? String(from + limit) : null;
    return { items: all.slice(from, from + limit), nextCursor: next };
  });
  get("/api/v1/threads/{id}", (call) =>
    threadOf(stateOf(call), call.params.id ?? "", { forAuthor: call.user !== null }),
  );
  post("/api/v1/threads", (call) => {
    const forum = forumOf(signedIn(call));
    const body = call.body as Schemas["NewThread"];
    forum.added += 1;
    const created: Thread = {
      ...body,
      id: id(0xb000 + forum.added),
      tag: body.tag.replace(/^#/, "").toLowerCase(),
      authorName: "Aziza Namuna",
      createdAt: new Date().toISOString(),
      replies: 0,
      hidden: false,
    };
    forum.threads.unshift(created);
    return created;
  });

  get("/api/v1/comments", (call) => {
    const target = call.query.get("target") ?? "";
    const forum = stateOf(call);
    if (target.startsWith("thread:")) {
      threadOf(forum, target.slice("thread:".length), { forAuthor: call.user !== null });
    }
    // The caller's own hidden comments come too, marked (the seeded ones are theirs).
    return page(commentsOf(forum, target).filter((c) => c.hidden || !forum.hidden.has(c.id)));
  });
  post("/api/v1/comments", (call) => {
    const forum = forumOf(signedIn(call));
    const { target, text } = call.body as Schemas["NewComment"];
    if (target.startsWith("thread:")) threadOf(forum, target.slice("thread:".length));
    forum.added += 1;
    const created = {
      id: id(0xb000 + forum.added),
      authorName: "Aziza Namuna",
      createdAt: new Date().toISOString(),
      text,
      hidden: false,
    };
    commentsOf(forum, target).push(created);
    return created;
  });

  post("/api/v1/admin/threads/{id}/hide", (call) => {
    const forum = moderating(call, null);
    threadOf(forum, call.params.id ?? "");
    forum.hidden.add(call.params.id ?? "");
  });
  post("/api/v1/admin/comments/{id}/hide", (call) => {
    const forum = stateOf(call);
    const comment = call.params.id ?? "";
    const target = [...forum.comments.entries()].find(([, list]) =>
      list.some((c) => c.id === comment && !isHidden(forum, c)),
    )?.[0];
    if (!target) {
      // As core-api: callers with no moderating role learn nothing, the others get a 404.
      const roles = rolesOf(signedIn(call));
      const moderates = ["moderator", "kubesec-admin", "teacher"].some((r) => roles.includes(r));
      throw moderates ? notFound() : new Fail(403, "forbidden");
    }
    moderating(call, target).hidden.add(comment);
  });
  get("/api/v1/admin/comments/rights", (call) => ({
    hide: mayHide(rolesOf(signedIn(call)), call.query.get("target")),
  }));
}
