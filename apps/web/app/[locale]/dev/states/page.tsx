import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { mocksEnabled } from "@/lib/mocks";
import { StatesBoard } from "./board";

export const metadata: Metadata = { title: "States", robots: { index: false } };

/**
 * Dev only: every component state side by side (motion part 11.6). Served by `next dev` and by
 * builds with the sample data on (review, browser tests); a production build without it has no
 * such page.
 */
export default function StatesPage() {
  if (process.env.NODE_ENV === "production" && !mocksEnabled) notFound();
  return <StatesBoard />;
}
