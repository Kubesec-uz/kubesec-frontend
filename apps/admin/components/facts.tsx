import type { ReactNode } from "react";

/** Label and value pairs of a detail page. */
export function Facts({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="m-0 flex flex-col">
      {rows.map(({ label, value }) => (
        <div
          key={label}
          className="border-line text-15 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t py-3"
        >
          <dt className="text-muted">{label}</dt>
          <dd className="text-fg m-0 text-right wrap-anywhere">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
