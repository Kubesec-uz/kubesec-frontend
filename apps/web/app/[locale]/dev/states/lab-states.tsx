"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, Ok, Prompt, TerminalOutput } from "@kubesec/ui";
import { useState } from "react";
import { LabStage, LabStatusCards, type LabInfo } from "@/components/labs/lab-parts";

type Session = Schemas["LabSession"];
type Run = Schemas["CheckRun"];

const AT = "2026-12-20T09:00:00Z";
const noop = () => undefined;
const back = { href: "/learn/pod-security-standards", label: "Darsga qaytish" };

const checks: Schemas["SessionCheck"][] = [
  { id: "netpol", title: "NetworkPolicy team-a da mavjud", points: 30, status: "pending" },
  { id: "blocked", title: "Podlar orasidagi trafik bloklangan", points: 40, status: "pending" },
  { id: "dns", title: "DNS ruxsat etilgan", points: 30, status: "pending" },
];

const LAB: LabInfo = {
  templateId: "netpol-default-deny",
  lessonId: null,
  name: "netpol-default-deny",
  title: "NetworkPolicy default-deny",
  description: "team-a namespaceʼidagi podlar orasidagi trafikni bloklang, DNSʼga ruxsat bering.",
  kind: "k8s",
  ttlMinutes: 45,
  tasks: [{ id: "t1", text: "Default-deny siyosatini yozing.", checks }],
  maxPoints: 100,
  passPoints: 80,
  hints: ["podSelector boʻsh boʻlsa siyosat barcha podlarga qoʻllanadi."],
  passed: false,
};

const BASE: Session = {
  id: "00000000-0000-7000-8000-000000000001",
  templateId: LAB.templateId,
  templateVersion: 1,
  title: LAB.title,
  description: LAB.description,
  locale: "uz",
  localeFallback: false,
  kind: "k8s",
  purpose: "playground",
  state: "ready",
  simulated: false,
  queuedAt: AT,
  readyAt: AT,
  expiresAt: null,
  extendMinutes: 15,
  extendsLeft: 2,
  hints: LAB.hints,
  maxPoints: 100,
  passPoints: 80,
  points: 0,
  passed: false,
  provisioning: [],
  tasks: LAB.tasks,
};

const result = (checkId: string, passed: boolean, message = ""): Run["results"][number] => ({
  checkId,
  status: passed ? "passed" : "failed",
  points: passed ? 30 : 0,
  maxPoints: 30,
  message,
  durationMs: 200,
});

const run = (results: Run["results"], state: Run["state"] = "done"): Run => ({
  id: "00000000-0000-7000-8000-000000000002",
  sessionId: BASE.id,
  state,
  requestedAt: AT,
  points: 0,
  maxPoints: 100,
  passed: false,
  results,
});

const step = (
  key: Schemas["ProvisioningStepKey"],
  state: Schemas["StepState"],
): Schemas["ProvisioningStep"] => ({ key, state });

/** The LabStates board's states, as the lab screen draws them (sample sessions, no API). */
const STATES: Record<string, { session: Session; run?: Run; seconds?: number }> = {
  queued: { session: { ...BASE, state: "queued", queuePosition: 2, queueEtaMinutes: 6 } },
  provisioning: {
    session: {
      ...BASE,
      state: "provisioning",
      provisioning: [
        step("environment", "done"),
        step("network", "active"),
        step("setup", "pending"),
        step("terminal", "pending"),
      ],
    },
  },
  ready: { session: BASE },
  checking: {
    session: { ...BASE, state: "checking" },
    run: run([result("netpol", true)], "running"),
  },
  failed: {
    session: { ...BASE, state: "failed" },
    run: run([
      result("netpol", true),
      result("blocked", false, "team-a podlari hali bir-biriga ulana oladi."),
      result("dns", true),
    ]),
  },
  passed: { session: { ...BASE, state: "passed", passed: true, points: 100 } },
  "last 5 minutes": { session: BASE, seconds: 4 * 60 + 12 },
  error: { session: { ...BASE, state: "error", errorCode: "LAB-RUNTIME" } },
  ended: { session: { ...BASE, state: "expired", endReason: "expired" } },
};

export function LabStates() {
  const [state, setState] = useState("provisioning");
  const sample = STATES[state] ?? STATES.ready!;
  const stage = (
    <LabStage
      lab={LAB}
      session={sample.session}
      busy={false}
      back={back}
      onStart={noop}
      onStop={noop}
    />
  );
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
        <div key={state} className="bg-code relative min-h-[300px] p-5">
          <TerminalOutput size="md">
            <Prompt>student@lab:~$</Prompt> kubectl get netpol -n team-a{"\n"}
            <Ok>{"default-deny   <none>   2m"}</Ok>
          </TerminalOutput>
          {stage}
        </div>
        <div key={`cards-${state}`} className="pt-6">
          <LabStatusCards
            lab={LAB}
            session={sample.session}
            run={sample.run ?? null}
            seconds={sample.seconds ?? null}
            busy={false}
            back={back}
            onExtend={noop}
            onCheck={noop}
            onStop={noop}
          />
        </div>
      </div>
    </div>
  );
}
