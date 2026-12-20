"use client";

import { Tabs, TabsList, TabsTrigger } from "@kubesec/ui";
import { useState, type ReactNode } from "react";
import { COMMUNITY_TABS, communityHref, type CommunityTab } from "@/lib/routes";

const isTab = (value: string): value is CommunityTab =>
  (COMMUNITY_TABS as readonly string[]).includes(value);

/**
 * The community tabs. The open tab is in the address (`?tab=`), so a link, a reload or "back"
 * opens it again; switching only replaces the address, the server already sent every tab.
 */
export function CommunityTabs({
  initial,
  forum,
  label,
  labels,
  children,
}: {
  initial: CommunityTab;
  /** The forum's tag filter and page, kept when the forum is opened again. */
  forum: { tag?: string; cursor?: string };
  label: string;
  labels: Record<CommunityTab, string>;
  /** The `TabsContent` of each tab. */
  children: ReactNode;
}) {
  const [tab, setTab] = useState(initial);
  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        if (!isTab(value)) return;
        setTab(value);
        window.history.replaceState(null, "", communityHref(value, forum));
      }}
      size="md"
      className="flex flex-col gap-8"
    >
      <TabsList aria-label={label}>
        {COMMUNITY_TABS.map((value) => (
          <TabsTrigger key={value} value={value}>
            {labels[value]}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  );
}
