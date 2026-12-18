import { Button } from "@kubesec/ui/core";
import { Layout } from "../components/Layout";
import { Heading, Lead, SUBMIT } from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";

export function PageExpired({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "login-page-expired.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr } = i18n;
  const { url } = kcContext;
  return (
    <Layout kcContext={kcContext} i18n={i18n} title={msgStr("pageExpiredTitle")}>
      <Heading>{msg("pageExpiredTitle")}</Heading>
      <Lead>{msg("ksExpiredText")}</Lead>
      <Button asChild size="xl" className={SUBMIT}>
        <a href={url.loginAction}>{msg("pageExpiredMsg2")}</a>
      </Button>
      <Button asChild variant="outline" size="xl" className={SUBMIT}>
        <a href={url.loginRestartFlowUrl}>{msg("pageExpiredMsg1")}</a>
      </Button>
    </Layout>
  );
}
