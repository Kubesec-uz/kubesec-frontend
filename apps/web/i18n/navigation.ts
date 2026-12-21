import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * Locale-aware replacements for next/link and next/navigation: `href`s stay as in lib/routes.ts
 * ("/learn") and get the current language's prefix ("/ru/learn").
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
