import { Button } from "@kubesec/ui";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { authConfigured } from "@/auth";
import { signOutAction } from "@/lib/auth-actions";
import { routes } from "@/lib/routes";
import { startHref, type SignInMode } from "@/lib/sign-in";

/** The `?error=` of the sign-in page: Auth.js codes, and `blocked` and `invite` from lib/api.ts. */
function errorKey(error: string) {
  if (error === "blocked" || error === "invite") return error;
  return error === "Configuration" ? "config" : "failed";
}

/**
 * What `/login` and `/register` show when the sign-in did not work. The forms themselves are the
 * themed pages of the identity server (apps/auth-theme).
 */
export async function SignInProblem({
  mode,
  callbackUrl,
  error,
}: {
  mode: SignInMode;
  /** The page to return to after signing in. */
  callbackUrl?: string;
  error?: string;
}) {
  const [t, locale] = await Promise.all([getTranslations("auth"), getLocale()]);
  const problem = errorKey(error ?? "Configuration");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-heading text-30 text-fg m-0 font-bold">{t("problemTitle")}</h1>
      <p
        role="alert"
        className="border-line-warning text-15 text-warning m-0 rounded-md border p-4"
      >
        {t(`errors.${problem}`)}
      </p>
      {authConfigured && problem === "failed" ? (
        <Button asChild size="xl" className="w-full py-[14px]">
          {/* A page load, not a client-side navigation: it starts the sign-in. */}
          <a href={startHref(mode, callbackUrl, locale)}>{t("retry")}</a>
        </Button>
      ) : null}
      {problem === "invite" ? (
        <>
          <Button asChild size="xl" className="w-full py-[14px]">
            <Link href={routes.register}>{t("signUpWithCode")}</Link>
          </Button>
          {/* The account that was not invited is signed in; another one cannot come in before. */}
          <form action={signOutAction}>
            <Button type="submit" variant="outline" size="xl" className="w-full py-[14px]">
              {t("signOut")}
            </Button>
          </form>
        </>
      ) : null}
      <Link
        href={routes.home}
        className="text-14 text-subtle hover:text-body flex min-h-11 items-center self-start"
      >
        {t("backHome")}
      </Link>
    </div>
  );
}
