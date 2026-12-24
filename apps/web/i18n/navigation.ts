import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

const navigation = createNavigation(routing);

/**
 * Locale-aware replacements for next/link and next/navigation: `href`s stay as in lib/routes.ts
 * ("/learn") and get the language's prefix ("/ru/learn"). `usePathname` gives the path without
 * it. An absolute URL is left as it is.
 */
export const { Link, usePathname, useRouter, getPathname } = navigation;

/** Typed explicitly so that TypeScript knows the code after it does not run. */
export const redirect: typeof navigation.redirect = navigation.redirect;
/** The same with 308: an address that has moved for good (an old docs path). */
export const permanentRedirect: typeof navigation.permanentRedirect = navigation.permanentRedirect;
