import { notFound } from "next/navigation";

/** Where instrumentation.ts sends malformed addresses: a 404 for everybody, without the panel. */
export default function MalformedAddress() {
  notFound();
}
