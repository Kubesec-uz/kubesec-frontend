import type { Schemas } from "@kubesec/api-client";
import { rolesOf } from "./oidc.ts";
import { Fail, id, notFound, page, perUser, signedIn, type Call, type router } from "./http.ts";

/**
 * The forum and the comments (core-api's community module, D-43 and D-115). What a test adds or
 * hides is kept per signed-in user; signed-out callers see the seeded forum. 25 threads, so the
 * forum has a second page (the web app shows 20).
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
}));

const reply = (n: number, text: string): Schemas["Comment"] => ({
  id: id(0x700 + n),
  authorName: AUTHOR,
  createdAt: `2026-12-0${2 + (n % 3)}T09:00:00Z`,
  text,
});

/** Comments by target: the threads have 1, 2 and 3 replies; any article or doc has one comment. */
const seeded = (target: string): Schemas["Comment"][] => {
  if (!target.startsWith("thread:")) return [{ ...reply(0, "[Izoh matni]"), id: id(0x601) }];
  const n = designed.findIndex((thread) => `thread:${thread.id}` === target) + 1;
  return Array.from({ length: n }, (_, i) =>
    reply(n * 10 + i, i === 0 ? "Calico va Cilium qoʻllab-quvvatlaydi, Flannel yoʻq." : "[Javob]"),
  );
};

const fresh = () => ({
  threads: [...designed, ...older],
  comments: new Map<string, Schemas["Comment"][]>(),
  hidden: new Set<string>(),
  /** Threads and comments this user added, for their ids. */
  added: 0,
});
const forumOf = perUser(fresh);
/** The seeded forum, as signed-out callers see it. */
const everyone = fresh();
const stateOf = ({ user }: Call) => (user ? forumOf(user) : everyone);
type Forum = ReturnType<typeof fresh>;

const commentsOf = (forum: Forum, target: string) => {
  const known = forum.comments.get(target);
  if (known) return known;
  const created = seeded(target);
  forum.comments.set(target, created);
  return created;
};
const visible = (forum: Forum, target: string) =>
  commentsOf(forum, target).filter((comment) => !forum.hidden.has(comment.id));

const threadOf = (forum: Forum, threadId: string): Thread => {
  const thread = forum.threads.find((item) => item.id === threadId);
  if (!thread || forum.hidden.has(thread.id)) throw notFound();
  return { ...thread, replies: visible(forum, `thread:${thread.id}`).length };
};

/** Teachers and administrators moderate (D-115); others get 403, as from core-api. */
function moderator(call: Call) {
  const roles = rolesOf(signedIn(call));
  if (!roles.includes("teacher") && !roles.includes("kubesec-admin")) {
    throw new Fail(403, "forbidden");
  }
  return stateOf(call);
}

export function forum({ get, post }: ReturnType<typeof router>) {
  get("/api/v1/threads", (call) => {
    const forum = stateOf(call);
    const tag = call.query.get("tag");
    // The tests' way to an API that does not answer: the forum tab shows its error state.
    if (tag === "xato") throw new Fail(503, "unavailable");
    const all = forum.threads
      .filter((thread) => !forum.hidden.has(thread.id) && (!tag || thread.tag === tag))
      .map(({ body: _body, ...card }) => ({
        ...card,
        replies: visible(forum, `thread:${card.id}`).length,
      }));
    const from = Number(call.query.get("cursor") ?? 0);
    const limit = Number(call.query.get("limit") ?? 20);
    const next = from + limit < all.length ? String(from + limit) : null;
    return { items: all.slice(from, from + limit), nextCursor: next };
  });
  get("/api/v1/threads/{id}", (call) => threadOf(stateOf(call), call.params.id ?? ""));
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
    };
    forum.threads.unshift(created);
    return created;
  });

  get("/api/v1/comments", (call) => {
    const target = call.query.get("target") ?? "";
    const forum = stateOf(call);
    if (target.startsWith("thread:")) threadOf(forum, target.slice("thread:".length));
    return page(visible(forum, target));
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
    };
    commentsOf(forum, target).push(created);
    return created;
  });

  post("/api/v1/admin/threads/{id}/hide", (call) => {
    const forum = moderator(call);
    threadOf(forum, call.params.id ?? "");
    forum.hidden.add(call.params.id ?? "");
  });
  post("/api/v1/admin/comments/{id}/hide", (call) => {
    const forum = moderator(call);
    const known = [...forum.comments.values()].flat().some((c) => c.id === call.params.id);
    if (!known || forum.hidden.has(call.params.id ?? "")) throw notFound();
    forum.hidden.add(call.params.id ?? "");
  });
}
