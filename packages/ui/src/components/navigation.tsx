"use client";

import NextLink from "next/link";
import { usePathname as useNextPathname } from "next/navigation";
import {
  createContext,
  useContext,
  type AnchorHTMLAttributes,
  type ComponentType,
  type ReactNode,
  type Ref,
} from "react";

/** A link of the kit: an app path ("/courses") and the attributes of an anchor. */
export type AppLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  ref?: Ref<HTMLAnchorElement>;
};

/**
 * How the kit links inside the app. Web passes its language-aware `Link` and `usePathname`
 * (next-intl: "/courses" becomes "/ru/courses", and the path comes back without "/ru"); admin
 * passes nothing and gets Next.js's own.
 */
export type Navigation = {
  Link: ComponentType<AppLinkProps>;
  /** The current path as the app's routes write it. */
  usePathname: () => string;
};

function useNextPath() {
  return useNextPathname() ?? "";
}

const NavigationContext = createContext<Navigation>({ Link: NextLink, usePathname: useNextPath });

export function NavigationProvider({
  value,
  children,
}: {
  value: Navigation;
  children: ReactNode;
}) {
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

/** The app's link (Server Components of the kit can render it too). */
export function AppLink(props: AppLinkProps) {
  const { Link } = useContext(NavigationContext);
  return <Link {...props} />;
}

/** The current path without what the app adds to it (web: the language prefix). */
export function useAppPathname(): string {
  return useContext(NavigationContext).usePathname();
}
