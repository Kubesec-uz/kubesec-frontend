"use client";

import { NavigationProvider, type Navigation } from "@kubesec/ui";
import type { ReactNode } from "react";
import { Link, usePathname } from "./navigation";

const navigation: Navigation = { Link, usePathname };

/** The kit's links and active-page checks use the language-aware navigation (D-19.11). */
export function UiNavigation({ children }: { children: ReactNode }) {
  return <NavigationProvider value={navigation}>{children}</NavigationProvider>;
}
