import { Button, Field, Input, SegmentedNav, SegmentedNavLink } from "@kubesec/ui";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { authConfigured } from "@/auth";
import { identityProviderAction, loginAction, registerAction } from "@/lib/auth-actions";
import { routes } from "@/lib/routes";

const IDP_BUTTON =
  "min-w-[188px] flex-1 rounded-md border border-line-strong p-[13px] text-center text-15 text-body-alt transition-colors hover:border-line-stronger hover:text-fg";

/** The `?error=` of the sign-in page: Auth.js codes, and `blocked` from lib/api.ts. */
function errorKey(error: string) {
  return error === "blocked" ? "blocked" : error === "Configuration" ? "config" : "failed";
}

/** Auth.dc.html "login" and "register" states (separate routes, same form). */
export async function AccountForm({
  mode,
  callbackUrl,
  error,
}: {
  mode: "login" | "register";
  /** The page to return to after signing in. */
  callbackUrl?: string;
  error?: string;
}) {
  const t = await getTranslations("auth");
  const login = mode === "login";
  const problem = error ?? (authConfigured ? undefined : "Configuration");
  const back = callbackUrl ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : "";

  return (
    <form action={login ? loginAction : registerAction} className="flex flex-col gap-5">
      <SegmentedNav>
        <SegmentedNavLink active={login}>
          <Link href={routes.login + back}>{t("tabs.login")}</Link>
        </SegmentedNavLink>
        <SegmentedNavLink active={!login}>
          <Link href={routes.register + back}>{t("tabs.register")}</Link>
        </SegmentedNavLink>
      </SegmentedNav>
      <h1 className="font-heading text-30 text-fg m-0 font-bold">
        {login ? t("loginTitle") : t("registerTitle")}
      </h1>
      {problem ? (
        <p
          role="alert"
          className="border-line-warning text-15 text-warning m-0 rounded-md border p-4"
        >
          {t(`errors.${errorKey(problem)}`)}
        </p>
      ) : null}
      {callbackUrl ? <input type="hidden" name="callbackUrl" value={callbackUrl} /> : null}
      {login ? null : (
        <Field label={t("name")}>
          <Input tone="card" name="name" autoComplete="name" placeholder={t("namePlaceholder")} />
        </Field>
      )}
      <Field label={t("email")}>
        <Input
          tone="card"
          type="email"
          name="email"
          autoComplete="email"
          placeholder={t("emailPlaceholder")}
        />
      </Field>
      {/* The password is entered on Keycloak's page, so neither form has a field (decisions.md). */}
      {login ? (
        <Link
          href={routes.forgotPassword}
          className="text-14 text-accent flex min-h-11 items-center self-end"
        >
          {t("forgot")}
        </Link>
      ) : null}
      <Button type="submit" size="xl" className="w-full py-[14px]">
        {login ? t("loginCta") : t("registerCta")}
      </Button>
      <div className="text-13 text-subtle flex items-center gap-3">
        <span aria-hidden="true" className="bg-line h-px flex-1" />
        {t("or")}
        <span aria-hidden="true" className="bg-line h-px flex-1" />
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          formAction={identityProviderAction.bind(null, "github")}
          className={IDP_BUTTON}
        >
          {t("github")}
        </button>
        <button
          type="submit"
          formAction={identityProviderAction.bind(null, "telegram")}
          className={IDP_BUTTON}
        >
          {t("telegram")}
        </button>
      </div>
    </form>
  );
}
