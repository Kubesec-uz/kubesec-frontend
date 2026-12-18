"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/forms/ask-dialog";

/**
 * "Saqlanmagan oʻzgarishlar" (Interactions board: any admin form, leaving with unsaved changes).
 * While `dirty`, a link to another page asks first; staying is the default (the focus is on
 * "Bekor qilish"). Closing or reloading the tab gets the browser's own question. The browser's
 * Back button is not asked about: the App Router gives no way to hold it.
 */
export function UnsavedGuard({ dirty }: { dirty: boolean }) {
  const t = useTranslations("form");
  const router = useRouter();
  const [leaving, setLeaving] = useState<string | null>(null);

  useEffect(() => {
    if (!dirty) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      // A new tab or window keeps this page as it is.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return;
      if (link.target && link.target !== "_self") return;
      const url = new URL(link.href);
      if (url.origin !== location.origin) return; // leaving the site: the browser asks
      if (url.pathname === location.pathname && url.search === location.search) return;
      // Before Next's <Link> sees it (capture, on the document); one question for all forms.
      event.preventDefault();
      event.stopImmediatePropagation();
      setLeaving(url.pathname + url.search + url.hash);
    };
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    document.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [dirty]);

  return (
    <ConfirmDialog
      open={leaving !== null}
      onOpenChange={(open) => (open ? undefined : setLeaving(null))}
      title={t("unsaved.title")}
      text={t("unsaved.text")}
      action={t("unsaved.leave")}
      run={async () => {
        if (leaving) router.push(leaving);
        return { ok: true, data: null };
      }}
    />
  );
}
