import { Button, OtpInput } from "@kubesec/ui/core";
import { useState } from "react";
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

const DIGITS = 6;

/** Second step of a staff sign-in: the code from the authenticator app. */
export function Otp({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "login-otp.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr } = i18n;
  const { url, otpLogin, message, messagesPerField } = kcContext;
  const [code, setCode] = useState("");
  const sending = useSending();
  const invalid = messagesPerField.existsError("totp");
  const credentials = otpLogin.userOtpCredentials;

  return (
    <Layout kcContext={kcContext} i18n={i18n} title={msgStr("ksOtpTitle")}>
      <Heading>{msg("ksOtpTitle")}</Heading>
      <Lead>{msg("ksOtpText")}</Lead>
      {invalid ? null : <Notice message={message} />}
      <form
        action={url.loginAction}
        method="post"
        className="flex flex-col gap-5"
        onSubmit={sending.onSubmit}
      >
        {credentials.length > 1 ? (
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="text-14 text-body mb-2 p-0">{msg("loginTotpDeviceName")}</legend>
            {credentials.map((credential) => (
              <label key={credential.id} className="text-15 text-body-alt flex items-center gap-3">
                <input
                  type="radio"
                  name="selectedCredentialId"
                  value={credential.id}
                  defaultChecked={credential.id === otpLogin.selectedCredentialId}
                  className="accent-accent size-4"
                />
                {credential.userLabel}
              </label>
            ))}
          </fieldset>
        ) : null}
        <OtpInput
          length={DIGITS}
          value={code}
          onChange={setCode}
          digitLabel={msgStr("ksOtpDigit")}
          name="otp"
        />
        {invalid ? (
          <span className="text-13 text-danger" role="alert">
            <ServerText html={messagesPerField.get("totp")} />
          </span>
        ) : null}
        <Button
          type="submit"
          size="xl"
          className={SUBMIT}
          disabled={code.length < DIGITS}
          loading={sending.loading()}
        >
          {msg("ksOtpCta")}
        </Button>
      </form>
      <TextLink href={url.loginRestartFlowUrl} className="self-start">
        {msg("ksOtherAccount")}
      </TextLink>
    </Layout>
  );
}
