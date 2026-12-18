import { Button, Field, Input } from "@kubesec/ui/core";
import { useState } from "react";
import { Layout } from "../components/Layout";
import { Heading, Lead, Notice, ServerText, SUBMIT, TextLink } from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";

/** Auth.dc.html "forgot password": ask for the e-mail, send a link. */
export function ResetPassword({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "login-reset-password.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr } = i18n;
  const { url, auth, message, messagesPerField } = kcContext;
  const [busy, setBusy] = useState(false);
  const invalid = messagesPerField.existsError("username");

  return (
    <Layout kcContext={kcContext} i18n={i18n} title={msgStr("ksForgotTitle")}>
      <Heading>{msg("ksForgotTitle")}</Heading>
      <Lead>{msg("emailInstruction")}</Lead>
      {invalid ? null : <Notice message={message} />}
      <form
        action={url.loginAction}
        method="post"
        className="flex flex-col gap-5"
        onSubmit={() => setBusy(true)}
      >
        <Field
          label={msg("email")}
          error={invalid ? <ServerText html={messagesPerField.get("username")} /> : undefined}
        >
          <Input
            tone="card"
            type="email"
            name="username"
            defaultValue={auth.attemptedUsername ?? ""}
            autoComplete="username"
            placeholder={msgStr("ksEmailPlaceholder")}
            aria-invalid={invalid}
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            required
          />
        </Field>
        <Button type="submit" size="xl" className={SUBMIT} disabled={busy}>
          {msg("ksForgotCta")}
        </Button>
      </form>
      <TextLink href={url.loginUrl} className="self-start">
        {msg("ksBackToLogin")}
      </TextLink>
    </Layout>
  );
}
