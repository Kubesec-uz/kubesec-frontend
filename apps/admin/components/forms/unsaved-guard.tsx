"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/forms/ask-dialog";

/** Where the person was going: a link's address, or the key of a history entry. */
type Leaving = { href: string } | { entry: string };

/**
 * "Saqlanmagan oʻzgarishlar" (Interactions board: any admin form, leaving with unsaved changes).
 * While `dirty`, leaving asks first; staying is the default (the focus is on "Bekor qilish"):
 * - a link to another page: the click is held before Next's <Link> sees it;
 * - Back and Forward: the Navigation API's `navigate` event comes before the step, and holding it
 *   keeps the browser where it is; "Saqlamasdan chiqish" then takes the step. (Popstate is too
 *   late: it comes after the step, and Next's router, listening since the page loaded, runs
 *   first.) The browser decides whether a page may hold the step (`cancelable`): within this
 *   document, and after Back with the browser's button only once per action on the page, so a
 *   second Back in a row leaves. Where it may not, or without the Navigation API, Back leaves
 *   as before;
 * - closing or reloading the tab, or Back to another document: the browser's own question
 *   (beforeunload).
 */
export function UnsavedGuard({ dirty }: { dirty: boolean }) {
  const t = useTranslations("form");
  const router = useRouter();
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  // Set while the history step that leaves is under way: the guard lets it through.
  const letGo = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    letGo.current = false;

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
      setLeaving({ href: url.pathname + url.search + url.hash });
    };

    const onNavigate = (event: NavigateEvent) => {
      if (letGo.current || event.navigationType !== "traverse" || !event.cancelable) return;
      if (!event.destination.key) return; // not one of this page's entries
      event.preventDefault();
      setLeaving({ entry: event.destination.key });
    };

    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    const nav = typeof navigation === "undefined" ? null : navigation;
    document.addEventListener("click", onClick, true);
    nav?.addEventListener("navigate", onNavigate);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("click", onClick, true);
      nav?.removeEventListener("navigate", onNavigate);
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
        if (leaving && "href" in leaving) router.push(leaving.href);
        else if (leaving) {
          letGo.current = true;
          // By key: after a held Forward, Chromium 160 ignores history.go(1) (measured).
          const step = navigation.traverseTo(leaving.entry);
          // If the entry is gone the step fails: the person stays, guarded, as with "Bekor qilish".
          step.committed?.catch(() => (letGo.current = false));
          step.finished?.catch(() => undefined);
        }
        return { ok: true, data: null };
      }}
    />
  );
}
