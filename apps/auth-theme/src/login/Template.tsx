import { Button } from "@kubesec/ui/core";
import type { TemplateProps } from "keycloakify/login/TemplateProps";
import { Layout } from "./components/Layout";
import { Heading, Lead, Notice, TextLink } from "./components/parts";
import type { I18n } from "./i18n";
import type { KcContext } from "./KcContext";

/**
 * The frame for the server pages that have no design of their own (profile update, account
 * linking, …): the same brand layout around the library's stock forms, styled by `classes` in
 * KcPage.tsx. The designed pages use <Layout> directly.
 */
export default function Template(props: TemplateProps<KcContext, I18n>) {
  const {
    kcContext,
    i18n,
    children,
    headerNode,
    infoNode,
    socialProvidersNode,
    displayInfo = false,
    displayMessage = true,
    documentTitle,
  } = props;
  const { msg } = i18n;
  const { auth, url, message, isAppInitiatedAction } = kcContext;

  return (
    <Layout kcContext={kcContext} i18n={i18n} title={documentTitle}>
      <Heading>{headerNode}</Heading>
      {auth?.showUsername && !auth.showResetCredentials ? (
        <TextLink href={url.loginRestartFlowUrl} className="self-start">
          {auth.attemptedUsername} · {msg("ksOtherAccount")}
        </TextLink>
      ) : null}
      {displayMessage && message && (message.type !== "warning" || !isAppInitiatedAction) ? (
        <Notice message={message} />
      ) : null}
      <div className="ks-stock flex flex-col gap-5">{children}</div>
      {auth?.showTryAnotherWayLink ? (
        <form action={url.loginAction} method="post">
          <input type="hidden" name="tryAnotherWay" value="on" />
          <Button type="submit" variant="outline" size="lg" className="w-full">
            {msg("doTryAnotherWay")}
          </Button>
        </form>
      ) : null}
      {socialProvidersNode}
      {displayInfo && infoNode ? <Lead className="text-14 text-subtle">{infoNode}</Lead> : null}
    </Layout>
  );
}
