"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionFailure } from "@kubesec/api-client/result";
import { Button, SegmentedControl, SegmentedControlItem } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { startLab } from "@/lib/actions/labs";
import { routes } from "@/lib/routes";

type Playground = Schemas["PlaygroundCard"];

const START_ERRORS = {
  conflict: "errors.start.conflict",
  rateLimited: "errors.start.rateLimited",
  unavailable: "errors.start.unavailable",
  planRequired: "errors.start.planRequired",
  notFound: "errors.start.notFound",
  forbidden: "errors.start.forbidden",
} as const;
type StartError = (typeof START_ERRORS)[keyof typeof START_ERRORS] | "errors.start.other";

const startError = (failure: ActionFailure): StartError => {
  const texts: Partial<Record<string, StartError>> = START_ERRORS;
  return (
    texts[failure.code === "email-unverified" ? "forbidden" : failure.error] ?? "errors.start.other"
  );
};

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
      setError({ templateId, text: t(startError(result)) });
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
            <SegmentedControlItem key={cluster.templateId} value={cluster.templateId}>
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
