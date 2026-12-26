"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Where the person was going: a link's address, or the key of a history entry. */
type Leaving = { href: string } | { entry: string };

/**
 * "Saqlanmagan oʻzgarishlar": while `dirty`, leaving a teacher's editor asks first, and staying
 * is the default. The admin panel's guard (apps/admin/components/forms/unsaved-guard.tsx) with
 * this app's dialog and words:
 * - a link to another page: the click is held before Next's <Link> sees it;
 * - Back and Forward: the Navigation API's `navigate` event is held where the browser lets a
 *   page hold it; elsewhere Back leaves as before;
 * - closing or reloading the tab: the browser's own question (beforeunload).
 */
export function UnsavedGuard({ dirty }: { dirty: boolean }) {
  const t = useTranslations("teach.unsaved");
  // Next's own router: the held address already has its language prefix.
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

  const leave = () => {
    const to = leaving;
    setLeaving(null);
    if (to && "href" in to) router.push(to.href);
    else if (to) {
      letGo.current = true;
      const step = navigation.traverseTo(to.entry);
      // If the entry is gone the step fails: the person stays, guarded.
      step.committed?.catch(() => (letGo.current = false));
      step.finished?.catch(() => undefined);
    }
  };

  return (
    <Dialog open={leaving !== null} onOpenChange={(open) => (open ? undefined : setLeaving(null))}>
      <DialogContent>
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("text")}</DialogDescription>
        <div className="flex flex-wrap justify-end gap-2.5">
          <DialogClose asChild>
            <Button type="button" variant="outline" size="md">
              {t("cancel")}
            </Button>
          </DialogClose>
          <Button type="button" variant="danger-solid" size="md" onClick={leave}>
            {t("leave")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
