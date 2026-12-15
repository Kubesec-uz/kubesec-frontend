import { notFound } from "next/navigation";

/** Unknown addresses (also "Jonli darslar" until Phase 6): the not-found page with the sidebar. */
export default function UnknownPage() {
  notFound();
}
