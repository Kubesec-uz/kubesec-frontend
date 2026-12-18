import { Button } from "@kubesec/ui/core";
import { Layout, siteUrl } from "../components/Layout";
import { Heading, Lead, ServerText, SUBMIT } from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";

/** Anything that went wrong outside a form: an expired link, a bad request. */
export function ErrorPage({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "error.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr } = i18n;
  const site = kcContext.skipLink ? undefined : siteUrl(kcContext);
  return (
    <Layout kcContext={kcContext} i18n={i18n} title={msgStr("ksErrorTitle")}>
      <Heading>{msg("ksErrorTitle")}</Heading>
      <Lead role="alert">
        <ServerText html={kcContext.message.summary} />
      </Lead>
      {site ? (
        <Button asChild size="xl" className={SUBMIT}>
          <a href={site}>{msg("backToApplication")}</a>
        </Button>
      ) : null}
    </Layout>
  );
}
