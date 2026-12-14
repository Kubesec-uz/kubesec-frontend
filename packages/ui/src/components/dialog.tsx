"use client";

import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

/** Centred modal: scrim rgba(3,6,14,.75); card #11151F, 18px radius, 28px padding, max 440px content-box (498px outer). */
export function DialogContent({
  className,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="bg-overlay-scrim fixed inset-0 z-50" />
      <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-6">
        <DialogPrimitive.Content
          className={cn(
            "border-line bg-card pointer-events-auto flex w-full max-w-[498px] flex-col gap-4 rounded-xl border p-7",
            className,
          )}
          {...props}
        >
          {children}
        </DialogPrimitive.Content>
      </div>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn("font-heading text-24 text-fg m-0 font-bold", className)}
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
      className={cn("text-15 text-subtle m-0 leading-[1.6]", className)}
      {...props}
    />
  );
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-wrap justify-end gap-2.5", className)} {...props} />;
}

/**
 * Side drawer on the same primitive (admin sidebar and compact app menu on small screens).
 * Not in the design: agreed as the mobile pattern.
 */
export function DrawerContent({
  side = "left",
  className,
  children,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { side?: "left" | "right" }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="bg-overlay-scrim fixed inset-0 z-50" />
      <DialogPrimitive.Content
        className={cn(
          "bg-code fixed inset-y-0 z-50 flex w-[min(300px,85vw)] flex-col overflow-y-auto",
          side === "left" ? "border-line left-0 border-r" : "border-line right-0 border-l",
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
