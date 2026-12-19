"use client";

import { AdminPageHeader, Button, Prompt, TerminalOutput, Warn } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { startTransition } from "react";

/** The API did not answer, or a page failed. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("errorPage");
  const router = useRouter();
  return (
    <>
      <AdminPageHeader
        title={t("title")}
        subtitle={t("text")}
        actions={
          <Button
            type="button"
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
        }
      />
      {/* The illustration floats once, like the landing's cards; reduced motion: still. */}
      <TerminalOutput className="rounded-card border-line bg-code motion-float box-content border p-6">
        <Prompt>$</Prompt> kubectl get page{"\n"}
        <Warn>Error from server (ServiceUnavailable)</Warn>
        {error.digest ? `\n# ${error.digest}` : null}
      </TerminalOutput>
    </>
  );
}
