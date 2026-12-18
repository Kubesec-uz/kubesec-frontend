import { Button } from "@kubesec/ui/core";
import { Layout } from "../components/Layout";
import { Notice, SUBMIT, useSending } from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";
import { CheckEmail } from "./CheckEmail";

/** "Check your email" while the address still has to be confirmed. */
export function VerifyEmail({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "login-verify-email.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr } = i18n;
  const { url, user, message, isAppInitiatedAction } = kcContext;
  const sending = useSending();
  return (
    <Layout kcContext={kcContext} i18n={i18n} title={msgStr("ksCheckEmailTitle")}>
      <CheckEmail
        i18n={i18n}
        text={msg("ksCheckEmailVerify", user?.email ?? "")}
        resendUrl={url.loginAction}
      >
        <Notice message={message} />
        {isAppInitiatedAction ? (
          <form action={url.loginAction} method="post" onSubmit={sending.onSubmit}>
            <Button
              type="submit"
              variant="outline"
              size="xl"
              className={SUBMIT}
              name="cancel-aia"
              value="true"
              loading={sending.loading("cancel-aia")}
            >
              {msg("doCancel")}
            </Button>
          </form>
        ) : null}
      </CheckEmail>
    </Layout>
  );
}
