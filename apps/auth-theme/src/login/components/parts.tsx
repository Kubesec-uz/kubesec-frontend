import { cn, SegmentedNav, SegmentedNavLink } from "@kubesec/ui/core";
import { kcSanitize } from "keycloakify/lib/kcSanitize";
import type { PasswordPolicies } from "keycloakify/login/KcContext/KcContext";
import { useEffect, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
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

export const PASSWORD_RULE_ID = "password-rule";

/**
 * What a new password has to be, under its field: the realm's own numbers, so nothing when the realm
 * has no rule. Beside the label, not in it: it describes the field (PASSWORD_RULE_ID) and stays when
 * an error shows.
 */
export function PasswordRule({ i18n, policies }: { i18n: I18n; policies?: PasswordPolicies }) {
  if (!policies?.length) return null;
  return (
    <p id={PASSWORD_RULE_ID} className="text-13 text-subtle m-0">
      {i18n.msg("ksPasswordRule", String(policies.length))}
    </p>
  );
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

/** Where a tab of AuthTabs leaves a note for the page it opens (see Layout's entrance). */
export const TAB_SWITCH_KEY = "ks-auth-tab";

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
  // The other tab is a new page: tell it that it was reached by switching tabs, so its form
  // slides in from that tab's side instead of rising like a fresh page.
  const leave = (to: "login" | "register") => () => {
    try {
      sessionStorage.setItem(TAB_SWITCH_KEY, to);
    } catch {
      // Storage blocked: the next page simply rises.
    }
  };
  return (
    <SegmentedNav variant="gradient" aria-label={msgStr("ksTabs")}>
      <SegmentedNavLink active={active === "login"}>
        <a href={loginUrl} onClick={active === "login" ? undefined : leave("login")}>
          {msg("doLogIn")}
        </a>
      </SegmentedNavLink>
      <SegmentedNavLink active={active === "register"}>
        <a href={registerUrl} onClick={active === "register" ? undefined : leave("register")}>
          {msg("doRegister")}
        </a>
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

/**
 * A form posts once: the button that sent it (by its `name`, "" for the unnamed submit) shows
 * its spinner, and a second submit (Enter, the other button) does nothing. Coming back to the
 * page with the browser's Back button (a page restored from the back/forward cache) makes the
 * form usable again.
 */
export function useSending() {
  const [sent, setSent] = useState<string | null>(null);
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) setSent(null);
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);
  return {
    onSubmit(event: FormEvent<HTMLFormElement>) {
      if (sent !== null) {
        event.preventDefault();
        return;
      }
      const submitter = (event.nativeEvent as SubmitEvent).submitter;
      setSent(submitter?.getAttribute("name") ?? "");
    },
    /** Pass to the `loading` of the button with this `name`. */
    loading: (name = "") => sent === name,
  };
}
