import { Slot } from "radix-ui";
import type { ComponentProps, CSSProperties } from "react";
import { Reveal } from "./reveal";

export type StaggerProps = ComponentProps<"div"> & {
  asChild?: boolean;
  /**
   * `mount`: the children rise one after another with the page's first paint (CSS only, no
   * JavaScript needed). `visible`: the same when the group first scrolls into view (<Reveal>).
   */
  when?: "mount" | "visible";
  /** Extra delay in ms before the first child. */
  delay?: number;
};

/**
 * Children enter one after another, `--stagger` (60 ms) apart; from the 12th on they share one
 * delay, so a long list never takes longer than the entrance limit. Works in server components.
 */
export function Stagger({ asChild, when = "mount", delay, style, ...props }: StaggerProps) {
  if (when === "visible")
    return <Reveal asChild={asChild} stagger delay={delay} style={style} {...props} />;
  const Comp = asChild ? Slot.Root : "div";
  return (
    <Comp
      data-stagger="mount"
      style={delay ? ({ ...style, "--ks-delay": `${delay}ms` } as CSSProperties) : style}
      {...props}
    />
  );
}
