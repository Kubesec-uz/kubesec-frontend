/**
 * The blue radial glow at the top of most public pages. It sits behind the header too, as in
 * the design, so the layouts wrap header + page in a `relative isolate` box.
 */
export function PageGlow() {
  return (
    <div
      aria-hidden="true"
      className="bg-page-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px]"
    />
  );
}
