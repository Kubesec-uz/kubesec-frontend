import { Button, Field, Input } from "@kubesec/ui/core";
import { Layout } from "../components/Layout";
import {
  Heading,
  Lead,
  Notice,
  ServerText,
  SUBMIT,
  TextLink,
  useSending,
} from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";

/** First staff sign-in: connect an authenticator app. */
export function ConfigTotp({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "login-config-totp.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr, advancedMsg } = i18n;
  const sending = useSending();
  const { url, totp, mode, message, messagesPerField, isAppInitiatedAction } = kcContext;
  const invalid = messagesPerField.existsError("totp", "userLabel");
  const error = (field: string) =>
    messagesPerField.existsError(field) ? (
      <ServerText html={messagesPerField.get(field)} />
    ) : undefined;
  const step = "text-15 text-body m-0 leading-[1.6]";

  return (
    <Layout kcContext={kcContext} i18n={i18n} title={msgStr("loginTotpTitle")}>
      <Heading>{msg("loginTotpTitle")}</Heading>
      <Lead>{msg("ksTotpText")}</Lead>
      {invalid ? null : <Notice message={message} />}
      <ol className="m-0 flex list-decimal flex-col gap-4 pl-5">
        <li className={step}>
          {msg("loginTotpStep1")}
          <ul className="text-subtle mt-1 list-disc pl-5">
            {totp.supportedApplications.map((app) => (
              <li key={app}>{advancedMsg(app)}</li>
            ))}
          </ul>
        </li>
        {mode === "manual" ? (
          <li className={step}>
            {msg("loginTotpManualStep2")}
            <code className="border-line bg-code text-fg text-14 mt-2 block rounded-md border p-3 font-mono break-all">
              {totp.totpSecretEncoded}
            </code>
            <TextLink href={totp.qrUrl}>{msg("loginTotpScanBarcode")}</TextLink>
          </li>
        ) : (
          <li className={step}>
            {msg("loginTotpStep2")}
            <img
              src={`data:image/png;base64, ${totp.totpSecretQrCode}`}
              alt={msgStr("ksTotpQrAlt")}
              width={180}
              height={180}
              className="mt-2 block rounded-md bg-white p-2"
            />
            <TextLink href={totp.manualUrl}>{msg("loginTotpUnableToScan")}</TextLink>
          </li>
        )}
        <li className={step}>{msg("loginTotpStep3")}</li>
      </ol>
      <form
        action={url.loginAction}
        method="post"
        className="flex flex-col gap-5"
        onSubmit={sending.onSubmit}
      >
        <Field label={msg("authenticatorCode")} error={error("totp")}>
          <Input
            tone="card"
            name="totp"
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-invalid={messagesPerField.existsError("totp")}
            required
          />
        </Field>
        <Field label={msg("loginTotpDeviceName")} error={error("userLabel")}>
          <Input
            tone="card"
            name="userLabel"
            autoComplete="off"
            aria-invalid={messagesPerField.existsError("userLabel")}
            required={totp.otpCredentials.length >= 1}
          />
        </Field>
        <input type="hidden" name="totpSecret" value={totp.totpSecret} />
        <input type="hidden" name="logout-sessions" value="on" />
        <Button type="submit" size="xl" className={SUBMIT} loading={sending.loading()}>
          {msg("ksTotpCta")}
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
