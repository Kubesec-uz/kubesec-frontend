import { cn, SegmentedNav, SegmentedNavLink } from "@kubesec/ui/core";
import { kcSanitize } from "keycloakify/lib/kcSanitize";
import type { ComponentProps, ReactNode } from "react";
import type { I18n } from "../i18n";

/** Text the server sends may carry simple markup (<b>, <br>): show it sanitized. */
export function ServerText({ html, ...props }: { html: string } & ComponentProps<"span">) {
  return <span {...props} dangerouslySetInnerHTML={{ __html: kcSanitize(html) }} />;
}

export function Heading({ children }: { children: ReactNode }) {
  return <h1 className="font-heading text-30 text-fg m-0 font-bold">{children}</h1>;
}

export function Lead({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-15 text-body m-0 leading-[1.6]", className)} {...props} />;
}

type MessageType = "success" | "warning" | "error" | "info";

const NOTICE_TONE: Record<MessageType, string> = {
  error: "border-line-danger text-danger",
  warning: "border-line-warning text-warning",
  success: "border-line-accent text-green",
  info: "border-line-strong text-body",
};

/** The server's message for the whole form (wrong password, expired link, "saved"). */
export function Notice({ message }: { message?: { type: MessageType; summary: string } }) {
  if (!message) return null;
  return (
    <p
      role={message.type === "error" || message.type === "warning" ? "alert" : "status"}
      className={cn("text-15 m-0 rounded-md border p-4", NOTICE_TONE[message.type])}
    >
      <ServerText html={message.summary} />
    </p>
  );
}

/** Kirish / Roʻyxatdan oʻtish. */
export function AuthTabs({
  i18n,
  active,
  loginUrl,
  registerUrl,
}: {
  i18n: I18n;
  active: "login" | "register";
  loginUrl: string;
  registerUrl: string;
}) {
  const { msg, msgStr } = i18n;
  return (
    <SegmentedNav aria-label={msgStr("ksTabs")}>
      <SegmentedNavLink active={active === "login"}>
        <a href={loginUrl}>{msg("doLogIn")}</a>
      </SegmentedNavLink>
      <SegmentedNavLink active={active === "register"}>
        <a href={registerUrl}>{msg("doRegister")}</a>
      </SegmentedNavLink>
    </SegmentedNav>
  );
}

export function TextLink({ className, children, ...props }: ComponentProps<"a">) {
  return (
    <a className={cn("text-14 text-accent flex min-h-11 items-center", className)} {...props}>
      {children}
    </a>
  );
}

export function OrDivider({ i18n }: { i18n: I18n }) {
  return (
    <div className="text-13 text-subtle flex items-center gap-3">
      <span aria-hidden="true" className="bg-line h-px flex-1" />
      {i18n.msg("ksOr")}
      <span aria-hidden="true" className="bg-line h-px flex-1" />
    </div>
  );
}

export const SUBMIT = "w-full py-[14px]";

export const IDP_BUTTON =
  "min-w-[188px] flex-1 rounded-md border border-line-strong p-[13px] text-center text-15 text-body-alt transition-colors hover:border-line-stronger hover:text-fg";
