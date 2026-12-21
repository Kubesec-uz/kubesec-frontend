import { cn, Hl, Ok, Prompt, TerminalOutput, TypeLines, Warn } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";
import { homeFigures } from "@/lib/content/home";

/** Inline timing for the hero utilities (--ks-delay, --ks-dur, --ks-from). */
export const heroTiming = (delay: string, more: { dur?: string; from?: string } = {}) =>
  ({
    "--ks-delay": delay,
    ...(more.dur && { "--ks-dur": more.dur }),
    ...(more.from && { "--ks-from": more.from }),
  }) as CSSProperties;

const STEPS = ["done", "done", "current", "todo", "todo", "todo", "todo", "todo"] as const;

/** One float of a card: from 1.5–1.8 s, over by 4.4 s (the reference's is 5 s, repeated). */
const FLOAT = "2.6s";

/**
 * The landing hero's product window: a lab task next to a terminal that types the task's
 * commands, with three floating cards around it. Its motion is the reference's sequence
 * (design/index.html) in 4.5 s instead of about 10 s, loops included, so that it is over within
 * WCAG 2.2.2's 5 s: the window rises at 0.4 s, the cards slide out at 0.8–1 s and float once,
 * the commands are typed from 1.1 s to 3.15 s, the lab card turns "✓ Bajarildi" at 3.4 s, "+10"
 * rises at 3.5 s and the prompt blinks once until 4.5 s (all times in `motion.css`, "The landing
 * hero"). Everything is CSS from the first paint; reduced motion shows the final state.
 */
export function HeroDemo() {
  const t = useTranslations("home");
  return (
    <div className="relative mt-[34px] w-full max-w-[1000px]">
      <div className="hero-rise relative z-[2]">
        <div
          aria-hidden="true"
          className="hero-rise-shadow shadow-hero-terminal pointer-events-none absolute inset-0 rounded-t-xl"
        />
        <div className="border-line-strong bg-surface relative flex flex-wrap overflow-hidden rounded-t-xl border border-b-0 text-left">
          <div className="border-line flex min-w-0 flex-[1_1_301px] flex-col border-r">
            <div className="border-line text-13 flex items-center justify-between border-b px-[18px] py-3">
              <div className="flex gap-4">
                <span className="text-fg font-semibold">{t("demo.task")}</span>
                <span className="text-subtle">{t("demo.hint")}</span>
              </div>
              <span className="text-warning font-mono">{t("demo.timer")}</span>
            </div>
            <div className="flex flex-col gap-3.5 px-[18px] py-5">
              <div
                role="img"
                aria-label={t("demo.counter", {
                  current: STEPS.indexOf("current") + 1,
                  total: STEPS.length,
                })}
                className="flex gap-[5px]"
              >
                {STEPS.map((step, i) => (
                  <span
                    key={i}
                    className={cn(
                      "rounded-pill h-1 flex-1",
                      step === "done" && "bg-green-light",
                      step === "current" && "bg-accent",
                      step === "todo" && "bg-line",
                    )}
                  />
                ))}
              </div>
              <span className="text-16 text-fg leading-[1.5] font-medium">
                {t("demo.taskText")}
              </span>
              <span className="text-14 text-muted leading-[1.6]">{t("demo.taskHint")}</span>
            </div>
          </div>
          <div className="bg-code flex min-w-0 flex-[2_1_520px] flex-col">
            <div className="border-line bg-surface text-13 flex items-center justify-between border-b px-4 py-2.5">
              <span aria-hidden="true" className="flex gap-2">
                <span className="bg-danger size-[11px] rounded-full" />
                <span className="bg-warning size-[11px] rounded-full" />
                <span className="bg-green-light size-[11px] rounded-full" />
              </span>
              <span className="text-fg font-semibold">{t("demo.terminal")}</span>
              <span className="text-green-light">{t("demo.connected")}</span>
            </div>
            {/* The reference sizes boxes without padding or border (content-box): 300px + 2 × 18px. */}
            <TerminalOutput size="xs" className="min-h-[336px] px-5 py-[18px]">
              <TypeLines
                prompt={<Prompt>student@lab:~$</Prompt>}
                cursor={{ at: 3400, blinks: 1 }}
                lines={[
                  { command: "kubectl get ns team-a --show-labels", at: 1100, typeMs: 450 },
                  {
                    output: (
                      <>
                        {"NAME     STATUS   AGE   LABELS\n"}
                        {"team-a   Active   4m    pod-security.kubernetes.io/enforce="}
                        <Hl>baseline</Hl>
                        {"\n"}
                      </>
                    ),
                    at: 1650,
                  },
                  { command: "kubectl apply -f privileged.yaml -n team-a", at: 1900, typeMs: 450 },
                  {
                    output: (
                      <Warn>
                        {'Error from server (Forbidden): pods "debug" is forbidden:\n'}
                        {'violates PodSecurity "baseline:latest": privileged'}
                      </Warn>
                    ),
                    at: 2450,
                  },
                  { command: "kubectl apply -f pod-fixed.yaml -n team-a", at: 2700, typeMs: 450 },
                  { output: <Ok>pod/debug created</Ok>, at: 3250 },
                ]}
              />
            </TerminalOutput>
          </div>
        </div>
      </div>

      <FloatCard
        className="top-[250px] left-[-150px]"
        style={heroTiming("0.8s", { from: "140px" })}
        floatAt="1.5s"
      >
        <span className="text-12 tracking-8 text-subtle">{t("demo.lab.label")}</span>
        <span className="text-15 text-fg font-semibold">{t("demo.lab.name")}</span>
        <span className="grid">
          <span
            className="hero-fade-out text-14 text-warning col-start-1 row-start-1 flex items-center gap-2"
            style={heroTiming("3.3s")}
          >
            <span className="bg-warning size-2 rounded-full" />
            {t("demo.lab.checking")}
          </span>
          <span
            className="hero-fade-in text-14 text-green-light col-start-1 row-start-1 flex items-center gap-2 font-semibold"
            style={heroTiming("3.4s")}
          >
            {t("demo.lab.done")}
          </span>
        </span>
        <span className="rounded-pill bg-line block h-1 overflow-hidden">
          <span className="hero-bar bg-gradient-cta block h-full" />
        </span>
      </FloatCard>

      <FloatCard
        className="top-[-46px] right-[-150px]"
        style={heroTiming("0.9s", { from: "-140px" })}
        floatAt="1.65s"
      >
        <span className="text-12 tracking-8 text-subtle">{t("demo.kube.label")}</span>
        <span className="font-heading text-30 text-fg relative font-bold">
          {t("demo.kube.value", { n: homeFigures.demoKube })}
          <span className="hero-points rounded-pill bg-success-soft text-14 text-green-light absolute top-[-4px] left-full ml-2.5 px-2.5 py-[3px] font-bold">
            {t("demo.kube.points")}
          </span>
        </span>
        <span className="text-13 text-muted">
          {t("demo.kube.rank", { rank: homeFigures.demoRank })}
        </span>
      </FloatCard>

      <FloatCard
        className="right-[-150px] bottom-[60px]"
        style={heroTiming("1s", { from: "-140px" })}
        floatAt="1.8s"
      >
        <span className="flex items-center gap-2.5">
          <span className="bg-warning-soft text-18 text-warning flex size-9 items-center justify-center rounded-[10px]">
            ★
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-14 text-fg font-semibold">{t("demo.certificate.label")}</span>
            <span className="text-12 text-subtle">
              {t("demo.certificate.text", { percent: homeFigures.demoProgress })}
            </span>
          </span>
        </span>
      </FloatCard>
    </div>
  );
}

/**
 * A card beside the window (wider screens only, as in the reference: hidden at ≤ 1280px).
 * Its 244px minimum is the reference's 210px content box with padding and border.
 */
function FloatCard({
  className,
  style,
  floatAt,
  children,
}: {
  className: string;
  style: CSSProperties;
  /** When its one float starts (it lasts FLOAT). */
  floatAt: string;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("hero-side absolute z-[3] hidden min-[1281px]:block", className)}
      style={style}
    >
      <div
        className="motion-float rounded-card border-line-strong bg-overlay-hero-card shadow-hero-card flex min-w-[244px] flex-col gap-2 border px-4 py-3.5"
        style={{ "--ks-delay": floatAt, "--ks-float": FLOAT } as CSSProperties}
      >
        {children}
      </div>
    </div>
  );
}
