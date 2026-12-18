import { Button } from "@kubesec/ui/core";
import { Layout, siteUrl } from "../components/Layout";
import { Heading, Lead, ServerText, SUBMIT } from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";

/** A result or a next step: "your e-mail is confirmed", "continue to set a password". */
export function Info({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "info.ftl" }>;
  i18n: I18n;
}) {
  const { msg, advancedMsgStr } = i18n;
  const { messageHeader, message, requiredActions, skipLink, pageRedirectUri, actionUri } =
    kcContext;
  const header = messageHeader ? advancedMsgStr(messageHeader) : message.summary;
  const actions = requiredActions?.map((a) => advancedMsgStr(`requiredAction.${a}`)).join(", ");
  const site = siteUrl(kcContext);
  const next = skipLink
    ? undefined
    : pageRedirectUri
      ? { href: pageRedirectUri, label: msg("doContinue") }
      : actionUri
        ? { href: actionUri, label: msg("proceedWithAction") }
        : site
          ? { href: site, label: msg("backToApplication") }
          : undefined;

  return (
    <Layout kcContext={kcContext} i18n={i18n} title={header.replace(/<[^>]*>/g, "")}>
      <Heading>
        <ServerText html={header} />
      </Heading>
      {messageHeader || actions ? (
        <Lead>
          {messageHeader ? <ServerText html={message.summary} /> : null}
          {actions ? <strong className="text-fg block font-semibold">{actions}</strong> : null}
        </Lead>
      ) : null}
      {next ? (
        <Button asChild size="xl" className={SUBMIT}>
          <a href={next.href}>{next.label}</a>
        </Button>
      ) : null}
    </Layout>
  );
}
