import { notFound } from "next/navigation";

/** Any unknown address under a language shows that language's not-found page (next-intl docs). */
export default function CatchAll() {
  notFound();
}
