import type { ReactNode } from "react";
import { Heading, Lead, TextLink } from "../components/parts";
import type { I18n } from "../i18n";

/**
 * "Check your email". The design has a 6-digit code screen here; the identity server confirms
 * by a link in the e-mail, so the screen tells the person to open that link.
 */
export function CheckEmail({
  i18n,
  text,
  resendUrl,
  backUrl,
  children,
}: {
  i18n: I18n;
  text: ReactNode;
  /** Sends the e-mail again. */
  resendUrl?: string;
  backUrl?: string;
  children?: ReactNode;
}) {
  const { msg } = i18n;
  return (
    <>
      <Heading>{msg("ksCheckEmailTitle")}</Heading>
      <Lead>{text}</Lead>
      <Lead className="text-14 text-subtle">{msg("ksCheckEmailSpam")}</Lead>
      {children}
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        {backUrl ? <TextLink href={backUrl}>{msg("ksBackToLogin")}</TextLink> : null}
        {resendUrl ? <TextLink href={resendUrl}>{msg("ksResend")}</TextLink> : null}
      </div>
    </>
  );
}
