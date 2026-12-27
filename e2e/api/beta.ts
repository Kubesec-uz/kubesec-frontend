import type { IncomingHttpHeaders } from "node:http";
import type { Schemas } from "@kubesec/api-client";
import { adminState } from "./admin.ts";
import { Fail, id, notFound, page, perUser, signedIn, type Call, type router } from "./http.ts";

/**
 * The closed beta (backend D-289 to D-293): signing up with an invite code, and the codes an
 * administrator makes. Two codes always exist; everything else is an unusable code.
 */
export const GOOD_CODE = "GOOD-BETA-CODE-2345";
/** Answers as if too many people had tried. */
export const BUSY_CODE = "BUSY-BETA-CODE-2345";

const plain = (code: string) => code.toUpperCase().replace(/[\s-]/g, "");

type SignUp = { body: Schemas["SignUp"]; headers: IncomingHttpHeaders };
/** What the web app sent, by the address signed up; for the tests (`/e2e/sign-ups`). */
const signUps = new Map<string, SignUp[]>();
export const signUpsOf = (email: string) => signUps.get(email) ?? [];

/** An account nobody invited: during the beta core-api refuses it everything (backend D-290). */
export const uninvited = (user: string | null) => Boolean(user?.startsWith("uninvited"));

const DAY = 24 * 3600 * 1000;
const at = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const seeds = () => [
  code(1, "DevSecOps guruhi, dekabr", "active", 2, 30, 10),
  code(2, "Hamkor universitet", "used_up", 1, 1, 5),
  code(3, "Meetup, noyabr", "expired", 4, 20, -3),
  code(4, "Xato bilan yuborilgan", "revoked", 0, 5, 12),
];

function code(
  n: number,
  note: string,
  status: Schemas["InviteCodeStatus"],
  used: number,
  maxUses: number,
  days: number,
): Schemas["AdminInviteCode"] {
  return {
    id: id(0x7910 + n),
    note,
    status,
    used,
    maxUses,
    expiresAt: at(days),
    createdAt: at(-20),
    createdBy: "[ADMINISTRATOR]",
    revokedAt: status === "revoked" ? at(-1) : null,
  };
}

const codesOf = perUser(() => ({ codes: seeds(), next: 0x7a00 }));

export function beta(routes: ReturnType<typeof router>) {
  routes.post("/api/v1/sign-up", (call) => {
    const body = call.body as Schemas["SignUp"];
    signUps.set(body.email, [...signUpsOf(body.email), { body, headers: call.headers }]);
    if (/[<>()]/.test(body.name)) {
      const fail = new Fail(422, "validation");
      fail.problem.errors = [{ field: "name", code: "invalid", message: "invalid" }];
      throw fail;
    }
    if (plain(body.code) === plain(BUSY_CODE)) throw new Fail(429, "rate-limited");
    if (plain(body.code) !== plain(GOOD_CODE)) throw new Fail(422, "invite-code-invalid");
  });

  const admins = (call: Call) => {
    const caller = signedIn(call);
    if (!caller.startsWith("admin")) throw new Fail(403, "forbidden");
    return { ...codesOf(caller), state: codesOf(caller), users: adminState(caller).users };
  };
  const codeOf = (call: Call) => {
    const found = admins(call).codes.find((item) => item.id === call.params.id);
    if (!found) throw notFound();
    return found;
  };
  routes.get("/api/v1/admin/invite-codes", (call) => page(admins(call).codes));
  routes.post("/api/v1/admin/invite-codes", (call) => {
    const { state } = admins(call);
    const { note, maxUses, expiresInDays } = call.body as Schemas["CreateInviteCode"];
    if (!note || maxUses < 1 || maxUses > 1000 || expiresInDays < 1 || expiresInDays > 365) {
      throw new Fail(422, "validation");
    }
    const invite: Schemas["AdminInviteCode"] = {
      ...code(0, note, "active", 0, maxUses, expiresInDays),
      id: id(state.next++),
      createdAt: at(0),
    };
    state.codes.unshift(invite);
    return { code: GOOD_CODE, invite };
  });
  routes.get("/api/v1/admin/invite-codes/{id}", (call) => {
    const invite = codeOf(call);
    const accounts = admins(call)
      .users.slice(0, invite.used)
      .map(({ id: userId, displayName, email, status }) => ({
        userId,
        displayName,
        email,
        status,
        at: at(-1),
      }));
    return { invite, accounts };
  });
  routes.post("/api/v1/admin/invite-codes/{id}/revoke", (call) => {
    const found = codeOf(call);
    if (found.revokedAt) throw notFound();
    return Object.assign(found, { status: "revoked", revokedAt: at(0) });
  });
}
