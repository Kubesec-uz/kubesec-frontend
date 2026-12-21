"use client";

import { Button, TerminalOutput, Prompt, Warn } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { startTransition } from "react";
import { routes } from "@/lib/routes";

/** What `error.tsx` files show, in the style of the 404 page. */
export function ErrorView({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errorPage");
  const tn = useTranslations("notFound");
  const router = useRouter();
  return (
    <main className="max-w-narrow mx-auto box-content flex flex-wrap items-center gap-14 px-6 py-24">
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-5">
        <h1 className="font-heading text-36 text-fg m-0 font-bold">{t("title")}</h1>
        <p className="text-17 text-muted m-0 leading-[1.6]">{t("text")}</p>
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            size="lg"
            onClick={() =>
              startTransition(() => {
                // The data comes from the server: load it again before rendering again.
                router.refresh();
                reset();
              })
            }
          >
            {t("retry")}
          </Button>
          <Button asChild variant="outline" size="lg" className="text-body-alt">
            <Link href={routes.home}>{tn("home")}</Link>
          </Button>
        </div>
      </div>
      {/* The illustration floats once, like the landing's cards; reduced motion: still. */}
      <TerminalOutput
        size="lg"
        className="rounded-card border-line bg-code motion-float box-content min-w-0 flex-[1_1_420px] border p-6"
      >
        <Prompt>$</Prompt> kubectl get page{"\n"}
        <Warn>Error from server (ServiceUnavailable)</Warn>
        {error.digest ? `\n# ${error.digest}` : null}
      </TerminalOutput>
    </main>
  );
}
