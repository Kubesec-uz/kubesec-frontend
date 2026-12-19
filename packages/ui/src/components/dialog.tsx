"use client";

import { motion } from "@kubesec/tokens";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useRef, type ComponentProps, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "../lib/cn";
import { prefersReducedMotion } from "../motion/media";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

/**
 * Centred modal: scrim rgba(3,6,14,.75); card #11151F, 18px radius, 28px padding, max 440px
 * content-box (498px outer), the floating shadow of the v2.2 modal boards. It scales in and out;
 * focus moves into it, Esc closes it and focus goes back to the trigger (Radix), or, without one,
 * to what had it when the dialog opened.
 *
 * Below 768px it is the v2.2 bottom sheet (MobileOverlays): full width at the bottom, 22px top
 * corners, #0C1018 with a #2A3242 top line, a 40×4 handle, full-width 48px buttons. It slides up,
 * and pulling the handle down closes it.
 *
 * `dismissible={false}` (dangerous and payment modals): a click on the scrim and pulling the sheet
 * down do not close it. Esc still does, which is the same as "Bekor qilish".
 *
 * The content is itself the fixed element (no wrapper): Radix keeps the portal's children mounted
 * only while their own exit animation runs, so a wrapper would cut it.
 */
export function DialogContent({
  className,
  children,
  dismissible = true,
  onInteractOutside,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { dismissible?: boolean }) {
  const close = useRef<HTMLButtonElement>(null);
  const drag = useSheetDrag(() => close.current?.click(), dismissible);
  // What had the focus when it opened. Radix gives the focus back to the trigger only; a dialog
  // opened by state (a link that asks first, a menu item) gives it back here instead. A menu item
  // goes with its menu, so for one the menu's button is kept (the menu is labelled by it).
  const before = useRef<HTMLElement | null>(null);
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="bg-overlay-scrim motion-scrim fixed inset-0 z-50" />
      <DialogPrimitive.Content
        onInteractOutside={(event) => {
          if (!dismissible) event.preventDefault();
          onInteractOutside?.(event);
        }}
        onOpenAutoFocus={(event) => {
          const active = document.activeElement;
          const menuButton = active?.closest('[role="menu"]')?.getAttribute("aria-labelledby");
          const from = menuButton ? document.getElementById(menuButton) : active;
          before.current = from instanceof HTMLElement && from !== document.body ? from : null;
          onOpenAutoFocus?.(event);
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          const target = before.current;
          before.current = null;
          if (event.defaultPrevented || !target?.isConnected) return;
          event.preventDefault();
          target.focus();
        }}
        className={cn(
          "border-line bg-card fixed z-50 flex flex-col gap-4 overflow-y-auto border",
          // Desktop: centred with `translate`, so the scale animation (transform) composes with it.
          "md:shadow-floating md:motion-dialog md:top-1/2 md:left-1/2 md:max-h-[calc(100dvh-48px)] md:w-[calc(100%-48px)] md:max-w-[498px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl md:p-7",
          "max-md:motion-sheet max-md:border-line-strong max-md:bg-surface max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[90dvh] max-md:gap-3 max-md:rounded-t-[22px] max-md:border-x-0 max-md:border-b-0 max-md:px-[18px] max-md:pt-2.5 max-md:pb-[22px]",
          className,
        )}
        {...props}
      >
        <div
          aria-hidden="true"
          className={cn(
            // 26px to grab; the negative bottom margin keeps the board's 12px gap to the title.
            "-mx-[18px] -mt-2.5 -mb-3 flex touch-none justify-center pt-2.5 pb-3 md:hidden",
            dismissible && "cursor-grab",
          )}
          {...drag}
        >
          <span className="rounded-pill bg-line-stronger h-1 w-10" />
        </div>
        {children}
        <DialogPrimitive.Close ref={close} hidden tabIndex={-1} />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/** Pull the sheet down by its handle: past 96px, or a quick flick, closes it. */
function useSheetDrag(close: () => void, enabled: boolean) {
  const start = useRef<{ y: number; at: number } | null>(null);
  // The handle is the sheet's first child.
  const sheetOf = (event: ReactPointerEvent<HTMLDivElement>) => event.currentTarget.parentElement;
  const offset = (event: ReactPointerEvent) =>
    start.current ? Math.max(0, event.clientY - start.current.y) : 0;
  const release = (event: ReactPointerEvent<HTMLDivElement>) => {
    const sheet = sheetOf(event);
    if (!start.current || !sheet) return;
    const distance = offset(event);
    const speed = distance / Math.max(1, performance.now() - start.current.at);
    start.current = null;
    if (distance > 96 || speed > 0.6) {
      // The exit animation slides on from where the finger left the sheet.
      close();
      return;
    }
    sheet.style.transition = prefersReducedMotion()
      ? "none"
      : `transform ${motion.duration.base} ${motion.easing.standard}`;
    sheet.style.transform = "";
  };
  return {
    onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
      const sheet = sheetOf(event);
      if (!enabled || !sheet) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      start.current = { y: event.clientY, at: performance.now() };
      sheet.style.transition = "none";
    },
    onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
      const sheet = sheetOf(event);
      if (!start.current || !sheet) return;
      sheet.style.transform = `translateY(${offset(event)}px)`;
    },
    onPointerUp: release,
    onPointerCancel: release,
  };
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn("font-heading text-24 max-md:text-19 text-fg m-0 font-bold", className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn(
        "text-15 text-subtle max-md:text-14 max-md:text-body m-0 leading-[1.6]",
        className,
      )}
      {...props}
    />
  );
}

/** Buttons right-aligned; in the mobile sheet they stack full width, the action on top. */
export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-wrap justify-end gap-2.5",
        "max-md:flex-col-reverse max-md:gap-3 max-md:*:min-h-12 max-md:*:w-full",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Side drawer on the same primitive (admin sidebar and compact app menu on small screens).
 * Not in the design: agreed as the mobile pattern. It slides in from its side.
 */
export function DrawerContent({
  side = "left",
  className,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { side?: "left" | "right" }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="bg-overlay-scrim motion-scrim fixed inset-0 z-50" />
      <DialogPrimitive.Content
        className={cn(
          "bg-code fixed inset-y-0 z-50 flex w-[min(300px,85vw)] flex-col overflow-y-auto",
          side === "left"
            ? "border-line motion-drawer-left left-0 border-r"
            : "border-line motion-drawer-right right-0 border-l",
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
