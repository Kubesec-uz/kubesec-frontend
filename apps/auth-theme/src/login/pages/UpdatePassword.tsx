import { Button, Field, Input } from "@kubesec/ui/core";
import { Layout } from "../components/Layout";
import {
  Heading,
  Notice,
  PASSWORD_RULE_ID,
  PasswordRule,
  ServerText,
  SUBMIT,
  useSending,
} from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";

/** Auth.dc.html "set new password": after a reset link, an invitation, or from the settings. */
export function UpdatePassword({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "login-update-password.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr } = i18n;
  const sending = useSending();
  const { url, message, messagesPerField, isAppInitiatedAction } = kcContext;
  const invalid = messagesPerField.existsError("password", "password-confirm");
  const error = (field: string) =>
    messagesPerField.existsError(field) ? (
      <ServerText html={messagesPerField.get(field)} />
    ) : undefined;

  return (
    <Layout kcContext={kcContext} i18n={i18n} title={msgStr("updatePasswordTitle")}>
      <Heading>{msg("updatePasswordTitle")}</Heading>
      {invalid ? null : <Notice message={message} />}
      <form
        action={url.loginAction}
        method="post"
        className="flex flex-col gap-5"
        onSubmit={sending.onSubmit}
      >
        <div className="flex flex-col gap-2">
          <Field label={msg("passwordNew")} error={error("password")}>
            <Input
              tone="card"
              type="password"
              name="password-new"
              autoComplete="new-password"
              placeholder={msgStr("ksNewPasswordPlaceholder")}
              aria-invalid={invalid}
              aria-describedby={PASSWORD_RULE_ID}
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              required
            />
          </Field>
          <PasswordRule i18n={i18n} policies={kcContext.passwordPolicies} />
        </div>
        <Field label={msg("passwordNewConfirm")} error={error("password-confirm")}>
          <Input
            tone="card"
            type="password"
            name="password-confirm"
            autoComplete="new-password"
            aria-invalid={invalid}
            required
          />
        </Field>
        {/* A new password ends the sessions on other devices. */}
        <input type="hidden" name="logout-sessions" value="on" />
        <Button type="submit" size="xl" className={SUBMIT} loading={sending.loading()}>
          {msg("ksNewPasswordCta")}
        </Button>
        {isAppInitiatedAction ? (
          <Button
            type="submit"
            variant="outline"
            size="xl"
            className={SUBMIT}
            name="cancel-aia"
            value="true"
            formNoValidate
            loading={sending.loading("cancel-aia")}
          >
            {msg("doCancel")}
          </Button>
        ) : null}
      </form>
    </Layout>
  );
}
