"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, SegmentedControl, SegmentedControlItem } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { startLab } from "@/lib/actions/labs";
import { contentLang } from "@/lib/content-lang";
import { labActionError } from "@/lib/lab-errors";
import { routes } from "@/lib/routes";

type Playground = Schemas["PlaygroundCard"];

/**
 * Starts a playground and opens its session's screen; the error, when there is one, is said
 * where the button is.
 */
export function usePlayStart() {
  const t = useTranslations("lab");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<{ templateId: string; text: string } | null>(null);
  const start = (templateId: string) => {
    setStarting(templateId);
    setError(null);
    startTransition(async () => {
      const result = await startLab(templateId, null);
      if (result.ok) {
        router.push(routes.playSession(result.data.id));
        return;
      }
      setStarting(null);
      setError({ templateId, text: t(labActionError("start", result)) });
    });
  };
  return { start, starting: pending ? starting : null, error };
}

/** One button that starts one playground ("+ YANGI SERVER YARATISH"). */
export function PlayStartButton({
  templateId,
  label,
  className,
}: {
  templateId: string | null;
  label: string;
  className?: string;
}) {
  const { start, starting, error } = usePlayStart();
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        className={className}
        disabled={!templateId}
        loading={starting !== null}
        onClick={() => templateId && start(templateId)}
      >
        {label}
      </Button>
      {error ? (
        <p role="alert" className="text-13 text-danger m-0">
          {error.text}
        </p>
      ) : null}
    </div>
  );
}

/** The cluster card: pick one of the Kubernetes playgrounds (the board's sizes) and start it. */
export function ClusterStart({
  clusters,
  label,
  sizeLabel,
  className,
  children,
}: {
  clusters: Playground[];
  label: string;
  sizeLabel: string;
  className?: string;
  /** Between the choice and the button (the card's lead). */
  children: ReactNode;
}) {
  const [picked, setPicked] = useState(clusters[0]?.templateId ?? "");
  const { start, starting, error } = usePlayStart();
  return (
    <>
      {clusters.length > 1 ? (
        <SegmentedControl
          variant="accent"
          aria-label={sizeLabel}
          value={picked}
          onValueChange={setPicked}
        >
          {clusters.map((cluster) => (
            <SegmentedControlItem
              key={cluster.templateId}
              lang={contentLang(cluster)}
              value={cluster.templateId}
            >
              {cluster.title}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      ) : null}
      {children}
      <div className="mt-auto flex flex-col gap-2">
        <Button
          className={className}
          disabled={!picked}
          loading={starting !== null}
          onClick={() => start(picked)}
        >
          {label}
        </Button>
        {error ? (
          <p role="alert" className="text-13 text-danger m-0">
            {error.text}
          </p>
        ) : null}
      </div>
    </>
  );
}
