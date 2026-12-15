import { Badge, Button, Card, Logo } from "@kubesec/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { authConfigured, getSessionUser } from "@/auth";
import { signInAction, signOutAction } from "@/lib/actions/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("signIn");
  return { title: t("title") };
}

type Search = Promise<{ callbackUrl?: string; error?: string }>;

/** The `?error=`: Auth.js codes, and `blocked` and `forbidden` from lib/api.ts. */
function errorKey(error: string) {
  switch (error) {
    case "blocked":
    case "forbidden":
      return error;
    case "Configuration":
      return "config";
    default:
      return "failed";
  }
}

/** /signin — not designed; the password is entered on Keycloak's page. */
export default async function SignInPage({ searchParams }: { searchParams: Search }) {
  const { callbackUrl, error } = await searchParams;
  const t = await getTranslations("signIn");
  const tc = await getTranslations("common");
  const problem = authConfigured ? error : "Configuration";
  // Someone without the admin role is signed in: another account needs a sign-out first.
  const user = problem ? await getSessionUser() : null;
  return (
    <main className="bg-gradient-glow-page-soft flex min-h-screen items-center justify-center bg-no-repeat px-6 py-14">
      <Card radius="large" className="flex w-full max-w-[420px] flex-col gap-5 p-8">
        <Logo size="sm">
          <Badge variant="solid" tone="warning" size="sm">
            {tc("badge")}
          </Badge>
        </Logo>
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-28 text-fg m-0 font-bold">{t("title")}</h1>
          <p className="text-15 text-muted m-0 leading-[1.6]">{t("text")}</p>
        </div>
        {problem ? (
          <p
            role="alert"
            className="border-line-warning text-15 text-warning m-0 rounded-md border p-4"
          >
            {t(`errors.${errorKey(problem)}`)}
          </p>
        ) : null}
        {user ? (
          <form action={signOutAction} className="flex flex-col gap-3">
            <p className="text-14 text-body m-0">
              {t("signedInAs", { name: user.email ?? user.name ?? "" })}
            </p>
            <Button type="submit" size="lg">
              {t("otherAccount")}
            </Button>
          </form>
        ) : (
          <form action={signInAction} className="flex flex-col">
            <input type="hidden" name="callbackUrl" value={callbackUrl ?? ""} />
            <Button type="submit" size="lg">
              {t("submit")}
            </Button>
          </form>
        )}
      </Card>
    </main>
  );
}
