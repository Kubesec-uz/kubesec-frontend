import { Button, Field, Input } from "@kubesec/ui/core";
import { Layout } from "../components/Layout";
import {
  AuthTabs,
  Heading,
  IDP_BUTTON,
  Notice,
  OrDivider,
  ServerText,
  SUBMIT,
  TextLink,
  useSending,
} from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";
import { CheckEmail } from "./CheckEmail";

/** Identity providers the design shows. Telegram is in the design but hidden for now. */
const SHOWN_PROVIDERS: Record<string, "ksGithub"> = { github: "ksGithub" };

/** Auth.dc.html "login". */
export function Login({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "login.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr } = i18n;
  const { url, realm, login, auth, social, message, messagesPerField, usernameHidden } = kcContext;
  const sending = useSending();

  // After "forgot password" the server comes back here with this one message: show the
  // "check your email" state instead of the form.
  if (message?.summary === msgStr("emailSentMessage")) {
    return (
      <Layout kcContext={kcContext} i18n={i18n} title={msgStr("ksCheckEmailTitle")}>
        <CheckEmail i18n={i18n} text={msg("ksCheckEmailReset")} backUrl={url.loginUrl} />
      </Layout>
    );
  }

  const fieldError = messagesPerField.existsError("username", "password");
  const providers = (social?.providers ?? []).filter((p) => p.alias in SHOWN_PROVIDERS);
  const canRegister =
    realm.password && realm.registrationAllowed && !kcContext.registrationDisabled;

  return (
    <Layout
      kcContext={kcContext}
      i18n={i18n}
      title={msgStr("doLogIn")}
      tabs={
        canRegister ? (
          <AuthTabs
            i18n={i18n}
            active="login"
            loginUrl={url.loginUrl}
            registerUrl={url.registrationUrl}
          />
        ) : undefined
      }
    >
      <Heading>{msg("ksLoginTitle")}</Heading>
      {fieldError ? null : <Notice message={message} />}
      {realm.password ? (
        <form
          action={url.loginAction}
          method="post"
          className="flex flex-col gap-5"
          onSubmit={sending.onSubmit}
        >
          {usernameHidden ? null : (
            <Field label={msg("email")}>
              <Input
                tone="card"
                type="email"
                name="username"
                defaultValue={login.username ?? ""}
                autoComplete="username"
                placeholder={msgStr("ksEmailPlaceholder")}
                aria-invalid={fieldError}
                // The first field of a page whose only purpose is this form.
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
                required
              />
            </Field>
          )}
          <Field
            label={msg("password")}
            error={
              fieldError ? (
                <ServerText html={messagesPerField.getFirstError("username", "password")} />
              ) : undefined
            }
          >
            <Input
              tone="card"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder={msgStr("ksPasswordPlaceholder")}
              aria-invalid={fieldError}
              required
            />
          </Field>
          {realm.resetPasswordAllowed ? (
            <TextLink href={url.loginResetCredentialsUrl} className="self-end">
              {msg("doForgotPassword")}
            </TextLink>
          ) : null}
          <input type="hidden" name="credentialId" value={auth.selectedCredential ?? ""} />
          <Button type="submit" size="xl" className={SUBMIT} loading={sending.loading()}>
            {msg("ksLoginCta")}
          </Button>
        </form>
      ) : null}
      {providers.length > 0 ? (
        <>
          {realm.password ? <OrDivider i18n={i18n} /> : null}
          <div className="flex flex-wrap gap-3">
            {providers.map((p) => {
              const label = SHOWN_PROVIDERS[p.alias];
              return (
                <a key={p.alias} href={p.loginUrl} className={IDP_BUTTON}>
                  {label ? msg(label) : p.displayName}
                </a>
              );
            })}
          </div>
        </>
      ) : null}
    </Layout>
  );
}
