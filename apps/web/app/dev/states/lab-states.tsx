"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, Ok, Prompt, TerminalOutput } from "@kubesec/ui";
import { useState } from "react";
import { SessionCards, SessionOverlay, SessionStatus } from "@/components/learn/lab-session";
import type { useMockLabSession } from "@/lib/mock/lab-session";

type Session = ReturnType<typeof useMockLabSession>;

const LAB: Schemas["LabContent"] = {
  courseCode: "POD-210",
  courseSlug: "pod-security-standards",
  description: "team-a namespaceʼidagi «debug» podini rootʼsiz ishga tushiring.",
  files: [],
  hint: "securityContext.runAsNonRoot: true",
  lessonId: "00000000-0000-7000-8000-000000000000",
  name: "Pod Security",
  slug: "pod-security-03",
  steps: [
    { text: "Pod rootʼsiz ishlaydi", command: "kubectl get pod debug -n team-a" },
    { text: "runAsNonRoot yoqilgan", command: "kubectl get pod debug -o yaml" },
    { text: "Namespace baseline darajasida", command: "kubectl get ns team-a --show-labels" },
  ],
  title: "Rootʼsiz pod",
};

const noop = () => undefined;
const BASE: Session = {
  phase: "ready",
  progress: 0,
  met: [true, true, true],
  remaining: 25 * 60,
  environment: 0,
  connection: "open",
  attempt: 0,
  restart: noop,
  check: noop,
  extend: noop,
  onCommand: () => new Set<string>(),
};

/** The LabStates board's states, as the lab screen draws them (no orchestrator needed). */
const STATES: Record<string, Partial<Session>> = {
  provisioning: { phase: "provisioning", progress: 1, connection: "connecting" },
  ready: {},
  checking: { phase: "checking", progress: 1, met: [true, false, false] },
  failed: { phase: "failed", met: [true, false, true] },
  passed: { phase: "passed" },
  "last 5 minutes": { remaining: 4 * 60 + 12 },
  reconnecting: { connection: "reconnecting", attempt: 2 },
  connecting: { connection: "connecting" },
  ended: { phase: "ended", remaining: 0, met: [true, false, false] },
};

export function LabStates() {
  const [state, setState] = useState("provisioning");
  const session = { ...BASE, ...STATES[state] };
  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Lab state" className="flex flex-wrap gap-2">
        {Object.keys(STATES).map((name) => (
          <Button
            key={name}
            variant={name === state ? "light" : "outline"}
            size="sm"
            aria-pressed={name === state}
            onClick={() => setState(name)}
          >
            {name}
          </Button>
        ))}
      </div>
      <div className="rounded-card border-line-strong bg-surface max-w-[720px] overflow-hidden border">
        <div className="border-line flex items-center justify-between gap-3 border-b px-5 py-3">
          <span className="text-14 text-fg font-mono font-semibold">{LAB.slug}</span>
          <SessionStatus session={session} />
        </div>
        <div key={state} className="bg-code relative min-h-[300px] p-5">
          <TerminalOutput size="md">
            <Prompt>student@lab:~$</Prompt> kubectl get pod debug -n team-a{"\n"}
            <Ok>{"debug   1/1   Running   0   2m"}</Ok>
          </TerminalOutput>
          <SessionOverlay session={session} lab={LAB} onRestart={noop} />
        </div>
        <div key={`cards-${state}`} className="pt-6">
          <SessionCards session={session} lab={LAB} onHint={noop} />
        </div>
      </div>
    </div>
  );
}
