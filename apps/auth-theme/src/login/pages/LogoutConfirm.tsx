import { Button } from "@kubesec/ui/core";
import { Layout, siteUrl } from "../components/Layout";
import { Heading, SUBMIT, TextLink, useSending } from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";

export function LogoutConfirm({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "logout-confirm.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr } = i18n;
  const { url, logoutConfirm } = kcContext;
  const sending = useSending();
  const site = logoutConfirm.skipLink ? undefined : siteUrl(kcContext);
  return (
    <Layout kcContext={kcContext} i18n={i18n} title={msgStr("logoutConfirmTitle")}>
      <Heading>{msg("logoutConfirmHeader")}</Heading>
      <form
        action={url.logoutConfirmAction}
        method="post"
        className="flex flex-col gap-5"
        onSubmit={sending.onSubmit}
      >
        <input type="hidden" name="session_code" value={logoutConfirm.code} />
        <Button
          type="submit"
          size="xl"
          className={SUBMIT}
          name="confirmLogout"
          loading={sending.loading("confirmLogout")}
        >
          {msg("doLogout")}
        </Button>
      </form>
      {site ? (
        <TextLink href={site} className="self-start">
          {msg("ksBackToSite")}
        </TextLink>
      ) : null}
    </Layout>
  );
}
