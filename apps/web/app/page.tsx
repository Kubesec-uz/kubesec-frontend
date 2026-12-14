import Link from "next/link";

/** Placeholder until Phase 2 builds the home page. */
export default function HomePage() {
  return (
    <main className="max-w-page mx-auto flex flex-col gap-4 px-6 py-24">
      <h1 className="font-heading text-40 text-fg m-0 font-bold">KubeSec.uz</h1>
      <p className="text-16 text-muted m-0">
        Phase 1: <Link href="/ui">/ui</Link>
      </p>
    </main>
  );
}
