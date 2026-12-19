"use client";

import {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedNav,
  SegmentedNavLink,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@kubesec/ui";
import { Demo } from "./board";

const SHORT = ["Faol (0)", "Arxiv (0)"];
const LONG = [
  "Rejalashtirilgan darslar (128)",
  "Yakunlangan yozuvlar (1 024)",
  "Bekor qilingan darslar (12)",
];

/**
 * The segmented control with short and long labels (the browser test measures these at 1440 and
 * 390 px): link tabs, panel tabs, the toggle group and the full-width auth switch.
 */
export function SegmentedDemos() {
  return (
    <>
      {[SHORT, LONG].map((labels) => {
        const size = labels === SHORT ? "short" : "long";
        return (
          <div key={size} className="flex flex-col gap-6" data-testid={`segmented-${size}`}>
            <Demo label={`SegmentedNav variant="tabs" · ${size} labels`}>
              <SegmentedNav aria-label={`Sahifa tablari, ${size}`}>
                {labels.map((label, i) => (
                  <SegmentedNavLink key={label} active={i === 0}>
                    <a href="#segmented">{label}</a>
                  </SegmentedNavLink>
                ))}
              </SegmentedNav>
            </Demo>
            <Demo label={`Tabs variant="pill" · ${size} labels`} className="flex flex-col gap-3">
              <Tabs variant="pill" defaultValue="0">
                <TabsList aria-label={`Panel tablari, ${size}`}>
                  {labels.map((label, i) => (
                    <TabsTrigger key={label} value={String(i)}>
                      {label}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {labels.map((label, i) => (
                  <TabsContent key={label} value={String(i)} className="text-14 text-body pt-3">
                    {label}
                  </TabsContent>
                ))}
              </Tabs>
            </Demo>
            <Demo label={`SegmentedControl variant="light" · ${size} labels`}>
              <SegmentedControl aria-label={`Davr, ${size}`} defaultValue="0">
                {labels.map((label, i) => (
                  <SegmentedControlItem key={label} value={String(i)}>
                    {label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </Demo>
            <Demo
              label={`SegmentedNav variant="gradient" · ${size} labels`}
              className="max-w-[420px]"
            >
              <SegmentedNav variant="gradient" aria-label={`Hisob, ${size}`} className="w-full">
                {labels.slice(0, 2).map((label, i) => (
                  <SegmentedNavLink key={label} active={i === 0}>
                    <a href="#segmented">{label}</a>
                  </SegmentedNavLink>
                ))}
              </SegmentedNav>
            </Demo>
          </div>
        );
      })}
    </>
  );
}
