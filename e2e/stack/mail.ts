import { expect, type APIRequestContext } from "@playwright/test";
import { MAIL } from "./env.ts";

/** A message of the mail catcher (Mailpit's `/api/v1/message/<ID>`). */
export type Mail = {
  ID: string;
  Subject: string;
  From: { Name: string; Address: string };
  HTML: string;
  Text: string;
};

/** The message to `address` with this subject, from the mail catcher; waits for it. */
export async function mailTo(request: APIRequestContext, address: string, subject: string) {
  const headers = { host: MAIL.host };
  let found: Mail | undefined;
  await expect
    .poll(
      async () => {
        const answer = await request.get(`${MAIL.url}/api/v1/search`, {
          headers,
          params: { query: `to:${address}` },
        });
        const { messages } = (await answer.json()) as { messages: { ID: string }[] };
        for (const { ID } of messages) {
          const message = await request.get(`${MAIL.url}/api/v1/message/${ID}`, { headers });
          const mail = (await message.json()) as Mail;
          if (mail.Subject === subject) {
            found = mail;
            return true;
          }
        }
        return false;
      },
      { message: `an e-mail to ${address}: “${subject}”`, timeout: 30_000 },
    )
    .toBe(true);
  return found!;
}
