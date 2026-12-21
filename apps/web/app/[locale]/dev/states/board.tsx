"use client";

import {
  BellIcon,
  Button,
  Card,
  CatalogCourseCard,
  CheckboxOption,
  CopyButton,
  Eyebrow,
  Field,
  IconButton,
  IndicatorDot,
  Input,
  SearchInput,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  cn,
  type ButtonProps,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useState, type ReactNode } from "react";
import * as m from "@/lib/mock/showcase";
import { routes } from "@/lib/routes";
import { FORCED, REDUCED, useForcedStates } from "./forced-states";
import { LabStates } from "./lab-states";
import { AdminDemos, LearningDemos, ListDemos, MotionDemos, NotFoundDemo } from "./motion-demos";
import { LoadingDemos, OverlayDemos } from "./overlay-demos";
import { SegmentedDemos } from "./segmented-demos";

const STATES = ["rest", "hover", "focus-visible", "pressed", "disabled", "loading"] as const;
export type State = (typeof STATES)[number];

/** The class that shows `state` without a pointer or keyboard (see forced-states.ts). */
export const forced = (state: State) =>
  state === "hover" || state === "focus-visible" || state === "pressed" ? FORCED[state] : undefined;

const SECTIONS = [
  ["buttons", "Buttons"],
  ["inputs", "Inputs & choices"],
  ["segmented", "Segmented controls"],
  ["cards", "Cards"],
  ["overlays", "Overlays & toasts"],
  ["loading", "Navigation, loading, empty & error"],
  ["motion", "Motion primitives"],
  ["learning", "Lesson, course, exam"],
  ["lab", "Lab states"],
  ["lists", "Leaderboard, notifications, settings"],
  ["admin", "Admin"],
  ["errors", "404 & error pages"],
] as const;

/**
 * Every component state side by side, for review (part 11.6). Hover, focus-visible and pressed
 * are drawn with the real CSS (forced-states.ts); animations replay with their "Qayta" buttons.
 * "Reduced motion" shows the CSS reduced variants here; the JavaScript ones (CountUp, FLIP,
 * dragging) follow the system setting only (DevTools → Rendering → prefers-reduced-motion).
 */
export function StatesBoard() {
  const twins = useForcedStates();
  const [reduced, setReduced] = useState(false);
  return (
    // A design board in Uzbek (D-19.45): its samples are Uzbek, so the whole board says so.
    <main lang="uz" className="bg-page-glow pb-24">
      <div className={cn("max-w-page mx-auto flex flex-col gap-12 px-6 pt-14", reduced && REDUCED)}>
        <header className="flex flex-col gap-3">
          <Eyebrow>{"// /dev/states"}</Eyebrow>
          <h1 className="font-heading text-40 text-fg m-0 font-bold">Component states</h1>
          <p className="text-16 text-muted m-0 max-w-[720px] leading-[1.6]">
            Every state of the shared components, side by side, with the real styles. Hover,
            focus-visible and pressed are forced with copies of the page&apos;s CSS rules (
            <output data-testid="twins">{twins}</output> rules); animations replay with their
            «Qayta» buttons. Variants are on <Link href="/ui">/ui</Link>.
          </p>
          <div className="text-14 text-body flex items-center gap-3">
            <Switch checked={reduced} onCheckedChange={setReduced} aria-labelledby="reduced" />
            <span id="reduced">
              Reduced motion (CSS variants; JavaScript ones follow the system setting)
            </span>
          </div>
          <nav aria-label="Sections" className="mt-2">
            <ul className="text-14 m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0">
              {SECTIONS.map(([id, title]) => (
                <li key={id}>
                  <a href={`#${id}`}>{title}</a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <Section id="buttons" title="Buttons">
          <ButtonMatrix />
          <Demo label="Live: loading keeps the width; a second click does nothing">
            <LoadingButton />
            <IconButton aria-label="Bildirishnomalar">
              <BellIcon />
              <IndicatorDot />
            </IconButton>
            <CopyButton
              text="kubectl get pods -n team-a"
              label="Nusxalash"
              copiedLabel="Nusxalandi"
            />
          </Demo>
          <Matrix
            label="IconButton"
            states={["rest", "hover", "focus-visible", "pressed", "disabled"]}
            render={(state) => (
              <IconButton
                aria-label="Bildirishnomalar"
                className={forced(state)}
                disabled={state === "disabled"}
              >
                <BellIcon />
              </IconButton>
            )}
          />
          <Matrix
            label="Tab"
            states={["rest", "hover", "focus-visible"]}
            render={(state) => (
              <Tabs defaultValue="b">
                <TabsList aria-label={`Tab, ${state}`}>
                  <TabsTrigger value="a" className={forced(state)}>
                    Kurslar
                  </TabsTrigger>
                  <TabsTrigger value="b">Lablar</TabsTrigger>
                </TabsList>
              </Tabs>
            )}
          />
          <Demo label="Live: the underline slides to the chosen tab" className="flex flex-col">
            <Tabs defaultValue="0">
              <TabsList aria-label="Kurslar">
                {m.homeTabs.map((label, i) => (
                  <TabsTrigger key={label} value={String(i)}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {m.homeTabs.map((label, i) => (
                <TabsContent key={label} value={String(i)} className="text-13 text-subtle pt-3">
                  {label}
                </TabsContent>
              ))}
            </Tabs>
          </Demo>
        </Section>

        <Section id="inputs" title="Inputs & choices">
          <Matrix
            label="Input"
            states={["rest", "hover", "focus-visible", "disabled"]}
            render={(state) => (
              <Input
                aria-label={`Email, ${state}`}
                placeholder="siz@misol.uz"
                className={forced(state)}
                disabled={state === "disabled"}
              />
            )}
          />
          <Demo label="Field: error (shakes once; reduced: still) · success (✓ pops)">
            <ErrorField />
            <Field label="Kod" success="Kod toʻgʻri" className="w-72">
              <Input defaultValue="KUBESEC2026" />
            </Field>
            <SearchInput label="Kurs qidirish" placeholder="Kurs qidirish" tone="card" />
          </Demo>
          <Matrix
            label="Switch (on)"
            states={["rest", "hover", "focus-visible", "pressed", "disabled"]}
            render={(state) => (
              <Switch
                aria-label={`Email xabarlar, ${state}`}
                defaultChecked
                className={forced(state)}
                disabled={state === "disabled"}
              />
            )}
          />
          {[false, true].map((checked) => (
            <Matrix
              key={String(checked)}
              label={checked ? "Checkbox (checked)" : "Checkbox"}
              states={["rest", "hover", "disabled"]}
              render={(state) => (
                <CheckboxOption
                  label="Pro"
                  defaultChecked={checked}
                  className={forced(state)}
                  disabled={state === "disabled"}
                />
              )}
            />
          ))}
        </Section>

        <Section id="segmented" title="Segmented controls">
          <SegmentedDemos />
        </Section>

        <Section id="cards" title="Cards">
          <Matrix
            label="Card (lift): one shadow level up on hover"
            states={["rest", "hover"]}
            render={(state) => (
              <Card lift className={cn("px-5 py-4", forced(state))}>
                <span className="text-15 text-fg font-medium">Pod Security Standards</span>
              </Card>
            )}
          />
          <Matrix
            label="CatalogCourseCard"
            states={["rest", "hover", "focus-visible"]}
            render={(state) => <CourseCard className={forced(state)} />}
          />
        </Section>

        <Section id="overlays" title="Overlays & toasts">
          <OverlayDemos />
        </Section>
        <Section id="loading" title="Navigation, loading, empty & error">
          <LoadingDemos />
        </Section>
        <Section id="motion" title="Motion primitives">
          <MotionDemos />
        </Section>
        <Section id="learning" title="Lesson, course, exam">
          <LearningDemos />
        </Section>
        <Section id="lab" title="Lab states">
          <LabStates />
        </Section>
        <Section id="lists" title="Leaderboard, notifications, settings">
          <ListDemos />
        </Section>
        <Section id="admin" title="Admin">
          <AdminDemos />
        </Section>
        <Section id="errors" title="404 & error pages">
          <NotFoundDemo />
        </Section>
      </div>
    </main>
  );
}

const BUTTONS: { variant: NonNullable<ButtonProps["variant"]>; label: string }[] = [
  { variant: "gradient", label: "Bepul boshlash" },
  { variant: "outline", label: "Kurslarni koʻrish" },
  { variant: "light", label: "DAVOM ETTIRISH →" },
  { variant: "success", label: "Keyingi lab →" },
  { variant: "danger-outline", label: "Labni toʻxtatish" },
  { variant: "danger-solid", label: "Ha, toʻxtatish" },
];

function ButtonMatrix() {
  return (
    <>
      {BUTTONS.map(({ variant, label }) => (
        <Matrix
          key={variant}
          label={`variant="${variant}"`}
          render={(state) => (
            <Button
              variant={variant}
              size="md"
              className={forced(state)}
              disabled={state === "disabled"}
              loading={state === "loading"}
            >
              {label}
            </Button>
          )}
        />
      ))}
    </>
  );
}

/** Saves for 1.5 s: the spinner shows, the width stays, clicks in between do nothing. */
function LoadingButton() {
  const [loading, setLoading] = useState(false);
  const [clicks, setClicks] = useState(0);
  return (
    <span className="flex items-center gap-3">
      <Button
        size="md"
        loading={loading}
        loadingText="Saqlanmoqda…"
        onClick={() => {
          setClicks((n) => n + 1);
          setLoading(true);
          setTimeout(() => setLoading(false), 1500);
        }}
      >
        Saqlash
      </Button>
      <output className="text-12 text-subtle font-mono">{clicks} sent</output>
    </span>
  );
}

function ErrorField() {
  const [error, setError] = useState<string>();
  return (
    <span className="flex w-72 flex-col gap-2">
      <Field label="Email" error={error}>
        <Input defaultValue="namuna@" aria-invalid={Boolean(error)} />
      </Field>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => setError(error ? undefined : "Email manzil notoʻgʻri")}
      >
        {error ? "Xatoni olib tashlash" : "Xato koʻrsatish"}
      </Button>
    </span>
  );
}

function CourseCard({ className }: { className?: string }) {
  const t = useTranslations("common");
  const course = m.catalogCourses[0]!;
  return (
    <CatalogCourseCard
      className={className}
      href={routes.courses}
      title={course.title}
      code={course.code}
      tag={course.tag}
      tagColor={course.tagColor}
      cover={course.cover}
      level={course.level}
      levelLabel={t(`levels.${course.level}`)}
      hours="[N] soat"
      description={course.description}
      author="[MUALLIF]"
      moreLabel={t("more")}
    />
  );
}

export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className="border-line flex scroll-mt-6 flex-col gap-6 border-t pt-10"
    >
      <h2 id={`${id}-h`} className="font-heading text-28 text-fg m-0 font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Demo({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-12 text-subtle m-0 font-mono font-normal">{label}</h3>
      <div className={className ?? "flex flex-wrap items-center gap-3"}>{children}</div>
    </div>
  );
}

/** One component in several states: a column per state, each labelled. */
export function Matrix({
  label,
  states = STATES,
  render,
}: {
  label: string;
  states?: readonly State[];
  render: (state: State) => ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-12 text-subtle m-0 font-mono font-normal">{label}</h3>
      <div className="overflow-x-auto">
        <div
          className="grid min-w-max items-start gap-x-5 gap-y-2"
          style={{ gridTemplateColumns: `repeat(${states.length}, minmax(140px, max-content))` }}
        >
          {states.map((state) => (
            <span key={state} className="text-11 text-subtle tracking-6 font-mono uppercase">
              {state}
            </span>
          ))}
          {states.map((state) => (
            <div key={state} data-state-cell={state} className="flex items-start">
              {render(state)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
