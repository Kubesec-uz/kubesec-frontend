import {
  ActivityHeatmap,
  AdminPageHeader,
  AdminSidebar,
  AppHeader,
  Avatar,
  Badge,
  BellIcon,
  BookIcon,
  Breadcrumb,
  Button,
  CatalogCourseCard,
  CertificateCard,
  CertificateIcon,
  Card,
  CheckboxOption,
  Container,
  DashboardCourseCard,
  DataTable,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  EmptyState,
  Eyebrow,
  FaqItem,
  Field,
  FocusHeader,
  FocusTitle,
  HomeCourseCard,
  IconButton,
  IconStat,
  IndicatorDot,
  Input,
  LessonListItem,
  Logo,
  LogoMark,
  ModuleAccordion,
  ModuleItem,
  Monogram,
  NotificationItem,
  Overline,
  PagerSimple,
  Pagination,
  PricingCard,
  ProgressBar,
  ProgressRing,
  PublicFooter,
  PublicHeader,
  QuizOption,
  QuizOptions,
  RadioCard,
  RadioCardGroup,
  RecommendationCard,
  SearchInput,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedNav,
  SegmentedNavLink,
  StarRating,
  StatTile,
  StepProgress,
  Switch,
  TabLink,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tag,
  TerminalIcon,
  TerminalOutput,
  TerminalPanel,
  TerminalStatus,
  Textarea,
  Tooltip,
  VideoIcon,
  type AvatarSize,
  type Column,
  type LogoSize,
} from "@kubesec/ui";
import { Comment, Cursor, Good, Hl, Ok, Prompt, Warn } from "@kubesec/ui";
import { color } from "@kubesec/tokens";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";
import { getAppHeaderProps, getFooterProps, getPublicHeaderProps } from "@/lib/navigation";
import { routes } from "@/lib/routes";
import * as m from "@/lib/mock/showcase";
import { LiveTerminal, OtpDemo, QuizDemo } from "./interactive";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("showcase");
  return { title: t("title"), robots: { index: false } };
}

const SECTIONS = [
  ["foundations", "Foundations"],
  ["logo", "Logo"],
  ["buttons", "Buttons"],
  ["badges", "Badges & tags"],
  ["cards", "Cards"],
  ["tabs", "Tabs"],
  ["segmented", "Segmented controls"],
  ["forms", "Form controls"],
  ["progress", "Progress"],
  ["avatars", "Avatars"],
  ["stats", "Stat tiles"],
  ["courses", "Course cards"],
  ["accordion", "Modules & lessons"],
  ["terminal", "Terminal"],
  ["quiz", "Quiz"],
  ["tables", "Data tables"],
  ["heatmap", "Activity heatmap"],
  ["pricing", "Pricing & FAQ"],
  ["feedback", "Empty state, dialog, tooltip"],
  ["menus", "Dropdown menus"],
  ["navigation", "Pagination & breadcrumb"],
  ["certificates", "Certificates & notifications"],
  ["layout", "Layout"],
] as const;

function Section({
  id,
  title,
  children,
}: {
  id: (typeof SECTIONS)[number][0];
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

function Demo({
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

const TYPE_SCALE = [
  ["font-heading text-56 font-bold", "Space Grotesk 56 / 700"],
  ["font-heading text-40 font-bold", "Space Grotesk 40 / 700"],
  ["font-heading text-28 font-bold", "Space Grotesk 28 / 700"],
  ["font-heading text-20 font-semibold", "Space Grotesk 20 / 600"],
  ["text-18", "Inter 18 / 400"],
  ["text-16 font-medium", "Inter 16 / 500"],
  ["text-15 font-semibold", "Inter 15 / 600"],
  ["text-14 font-bold", "Inter 14 / 700"],
  ["font-mono text-14", "JetBrains Mono 14 / 400"],
  ["font-mono text-14 font-bold", "JetBrains Mono 14 / 700"],
] as const;

const RADII = [
  ["rounded-xs", "xs 6"],
  ["rounded-sm", "sm 8"],
  ["rounded-input", "input 10"],
  ["rounded-md", "md 12"],
  ["rounded-lg", "lg 14"],
  ["rounded-card", "card 16"],
  ["rounded-xl", "xl 18"],
  ["rounded-card-large", "card-large 20"],
  ["rounded-xxl", "xxl 22"],
  ["rounded-xxxl", "xxxl 24"],
  ["rounded-pill", "pill"],
] as const;

const BUTTON_VARIANTS = [
  "gradient",
  "outline",
  "light",
  "success",
  "danger-outline",
  "danger-solid",
  "primary",
  "ghost",
] as const;

const AVATAR_SIZES: AvatarSize[] = [24, 26, 34, 36, 38, 56, 60, 96];
const LOGO_SIZES: LogoSize[] = ["xs", "sm", "md", "lg", "xl"];

type UserRow = (typeof m.adminUsers)[number];
type BoardRow = (typeof m.leaderboardRows)[number];

export default async function ShowcasePage() {
  const t = await getTranslations();
  const level = (n: 1 | 2 | 3) => t(`common.levels.${n}`);
  const [publicHeader, footer, appHeader] = await Promise.all([
    getPublicHeaderProps(routes.courses),
    getFooterProps(),
    getAppHeaderProps({ initials: m.userInitials, unread: true }, "learn"),
  ]);

  const userColumns: Column<UserRow>[] = [
    { key: "name", header: m.adminUserColumns.user, className: "font-medium text-fg" },
    { key: "email", header: m.adminUserColumns.email, className: "text-body" },
    {
      key: "plan",
      header: m.adminUserColumns.plan,
      cell: (r) => <Badge tone={r.plan === "Pro" ? "blue" : "muted"}>{r.plan}</Badge>,
    },
    {
      key: "status",
      header: m.adminUserColumns.status,
      cell: (r) => <Badge tone={r.statusTone}>{r.status}</Badge>,
    },
    { key: "date", header: m.adminUserColumns.registered, className: "text-body" },
    {
      key: "actions",
      header: "Amallar",
      hideHeader: true,
      align: "right",
      cell: () => (
        <IconButton aria-label="Amallar" className="size-8">
          •••
        </IconButton>
      ),
    },
  ];

  const boardColumns: Column<BoardRow>[] = [
    { key: "rank", header: "OʻRIN", className: "font-mono text-subtle" },
    { key: "name", header: "FOYDALANUVCHI", className: "font-medium text-fg" },
    { key: "flags", header: "BAYROQLAR", cell: () => "[N]" },
    { key: "labs", header: "LABLAR", cell: () => "[N]" },
    {
      key: "kube",
      header: "KUBE",
      align: "right",
      cell: () => "[N]",
      className: "font-mono text-warning",
    },
  ];

  // A design board in Uzbek (D-19.45): its samples are Uzbek, so the whole board says so.
  return (
    <main lang="uz" className="bg-page-glow pb-24">
      <Container className="flex flex-col gap-12 pt-14">
        <header className="flex flex-col gap-3">
          <Eyebrow>{"// /ui"}</Eyebrow>
          <h1 className="font-heading text-40 text-fg m-0 font-bold">{t("showcase.title")}</h1>
          <p className="text-16 text-muted m-0 max-w-[640px] leading-[1.6]">
            {t("showcase.intro")}
          </p>
          <nav aria-label={t("showcase.toc")} className="mt-2">
            <ul className="text-14 m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0">
              {SECTIONS.map(([id, title]) => (
                <li key={id}>
                  <a href={`#${id}`}>{title}</a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        {/* ───────────── Foundations ───────────── */}
        <Section id="foundations" title="Foundations">
          {Object.entries(color).map(([group, values]) => (
            <Demo
              key={group}
              label={`color.${group}`}
              className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3"
            >
              {Object.entries(values as Record<string, unknown>)
                .filter((e): e is [string, string] => typeof e[1] === "string")
                .map(([name, value]) => (
                  <div key={name} className="text-12 flex flex-col gap-1.5">
                    <span
                      className="border-line-strong h-12 rounded-sm border"
                      style={{ background: value }}
                    />
                    <span className="text-body-alt">{name}</span>
                    <span className="text-subtle font-mono">{value}</span>
                  </div>
                ))}
            </Demo>
          ))}
          <Demo label="type scale" className="flex flex-col gap-3">
            {TYPE_SCALE.map(([cls, label]) => (
              <div key={label} className="flex flex-wrap items-baseline gap-4">
                <span className="text-12 text-subtle w-56 shrink-0 font-mono">{label}</span>
                <span className={`${cls} text-fg`}>Klasterni buzib koʻring</span>
              </div>
            ))}
            <div className="flex flex-wrap items-baseline gap-4">
              <span className="text-12 text-subtle w-56 shrink-0 font-mono">Inter cyrillic</span>
              <span className="text-18 text-fg">Безопасность Kubernetes</span>
            </div>
          </Demo>
          <Demo label="radius">
            {RADII.map(([cls, label]) => (
              <div key={label} className="text-12 text-subtle flex flex-col items-center gap-1.5">
                <span className={`border-line-stronger bg-card size-16 border ${cls}`} />
                {label}
              </div>
            ))}
          </Demo>
          <Demo label="gradients & backgrounds">
            {[
              "bg-gradient-cta",
              "bg-gradient-certificate",
              "bg-gradient-cover-navy",
              "bg-gradient-cover-blue",
              "bg-gradient-cover-cyan",
              "bg-gradient-cover-green",
              "bg-gradient-cover-amber",
              "bg-gradient-cover-rust",
              "bg-app-hero",
              "bg-gradient-dot-grid",
            ].map((cls) => (
              <div key={cls} className="text-12 text-subtle flex flex-col gap-1.5">
                <span className={`border-line h-16 w-36 rounded-sm border ${cls}`} />
                {cls}
              </div>
            ))}
          </Demo>
          <Demo label="eyebrow · overline · gradient text · stars">
            <Eyebrow>{"// narxlar"}</Eyebrow>
            <Eyebrow tone="warning">KUBESEC LABS</Eyebrow>
            <Overline>UMUMIY FAOLLIK</Overline>
            <span className="text-gradient-cta font-heading text-28 font-bold">
              Keyin himoyalang.
            </span>
            <span className="text-14 text-muted">
              <StarRating label="[N]/5" /> [N]/5 baho
            </span>
          </Demo>
        </Section>

        {/* ───────────── Logo ───────────── */}
        <Section id="logo" title="Logo">
          <Demo label="LogoMark xs · sm · md · lg · xl">
            {LOGO_SIZES.map((s) => (
              <LogoMark key={s} size={s} />
            ))}
          </Demo>
          <Demo label="Logo (mark + wordmark)">
            {LOGO_SIZES.map((s) => (
              <Logo key={s} size={s} />
            ))}
          </Demo>
          <Demo label='Logo surface="light" (white paper: ".uz" #078A57)'>
            <div className="bg-fg rounded-card px-6 py-4">
              <Logo size="2xl" surface="light" />
            </div>
          </Demo>
        </Section>

        {/* ───────────── Buttons ───────────── */}
        <Section id="buttons" title="Buttons">
          {BUTTON_VARIANTS.map((v) => (
            <Demo key={v} label={`variant="${v}"  · sm · md · lg · xl · compact`}>
              {(["sm", "md", "lg", "xl", "compact"] as const).map((s) => (
                <Button key={s} variant={v} size={s}>
                  {v === "danger-outline" || v === "danger-solid"
                    ? "Labni toʻxtatish"
                    : "Bepul boshlash"}
                </Button>
              ))}
              <Button variant={v} disabled>
                disabled
              </Button>
            </Demo>
          ))}
          <Demo label='shape="rounded" (lab) · size="block" · asChild link'>
            <Button variant="success" shape="rounded">
              Keyingi lab →
            </Button>
            <Button variant="gradient" shape="rounded">
              Tekshirish
            </Button>
            <Button variant="outline" shape="rounded">
              Maslahat
            </Button>
            <Button variant="light" size="lg">
              DAVOM ETTIRISH →
            </Button>
            <div className="w-72">
              <Button size="block">Pro’ga oʻtish</Button>
            </div>
            <Button asChild variant="outline">
              <Link href={routes.courses}>Kurslarni koʻrish</Link>
            </Button>
          </Demo>
          <Demo label="IconButton + IndicatorDot">
            <IconButton aria-label={t("nav.notifications")}>
              <BellIcon />
              <IndicatorDot />
            </IconButton>
          </Demo>
        </Section>

        {/* ───────────── Badges ───────────── */}
        <Section id="badges" title="Badges & tags">
          {(["soft", "outline", "solid"] as const).map((v) => (
            <Demo key={v} label={`Badge variant="${v}" · md · sm`}>
              {(["blue", "green", "warning", "danger", "muted"] as const).map((tone) => (
                <Badge key={tone} variant={v} tone={tone}>
                  {tone === "green"
                    ? "Faol"
                    : tone === "danger"
                      ? "Bloklangan"
                      : tone === "warning"
                        ? "Taklif yuborilgan"
                        : tone === "blue"
                          ? "Pro"
                          : "Bepul"}
                </Badge>
              ))}
              {(["blue", "green", "warning"] as const).map((tone) => (
                <Badge key={tone} variant={v} tone={tone} size="sm">
                  {tone === "warning" ? "Admin" : "Tasdiqlangan"}
                </Badge>
              ))}
            </Demo>
          ))}
          <Demo label="Tag accent · outline (sm, md) · solid">
            <Tag variant="accent">PRO</Tag>
            <Tag variant="accent">BEPUL</Tag>
            <Tag variant="outline">LAB</Tag>
            <Tag variant="outline" size="md">
              KURS
            </Tag>
            <Tag variant="solid" fill="var(--color-accent)">
              Amaliy kurs
            </Tag>
            <Tag variant="solid" fill="var(--color-green-light)">
              Yangi
            </Tag>
            <Tag variant="solid" fill="var(--color-warning)">
              Sertifikatga tayyorgarlik
            </Tag>
          </Demo>
        </Section>

        {/* ───────────── Cards ───────────── */}
        <Section id="cards" title="Cards">
          <Demo label="tone" className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
            {(
              [
                "surface",
                "raised",
                "panel",
                "inset",
                "accent",
                "selected",
                "success",
                "warning",
                "danger",
              ] as const
            ).map((tone) => (
              <Card
                key={tone}
                tone={tone}
                className="text-12 text-body flex h-24 items-end p-4 font-mono"
              >
                {tone}
              </Card>
            ))}
          </Demo>
        </Section>

        {/* ───────────── Tabs ───────────── */}
        <Section id="tabs" title="Tabs">
          <Demo label='variant="section" size="lg" (home)' className="flex flex-col">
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
          <Demo label='variant="section" size="md" (community)' className="flex flex-col">
            <Tabs defaultValue="a" size="md">
              <TabsList aria-label="Kurslar">
                {m.homeTabs.slice(0, 3).map((label, i) => (
                  <TabsTrigger key={label} value={["a", "b", "c"][i]!}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {m.homeCourses.map((c, i) => (
                <TabsContent
                  key={c.title}
                  value={["a", "b", "c"][i]!}
                  className="text-14 text-muted pt-4"
                >
                  {c.description}
                </TabsContent>
              ))}
            </Tabs>
          </Demo>
          <Demo
            label='variant="nav" size="lg" tone accent · warning'
            className="flex flex-col gap-6"
          >
            <Tabs defaultValue="0" variant="nav">
              <TabsList aria-label="Kabinet">
                {m.dashboardTabs.main.map((label, i) => (
                  <TabsTrigger key={label} value={String(i)}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {m.dashboardTabs.main.map((label, i) => (
                <TabsContent key={label} value={String(i)} className="text-13 text-subtle pt-3">
                  {label}
                </TabsContent>
              ))}
            </Tabs>
            <Tabs defaultValue="0" variant="nav" tone="warning">
              <TabsList aria-label="CTF">
                {m.ctfTabs.map((label, i) => (
                  <TabsTrigger key={label} value={String(i)}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {m.ctfTabs.map((label, i) => (
                <TabsContent key={label} value={String(i)} className="text-13 text-subtle pt-3">
                  {label}
                </TabsContent>
              ))}
            </Tabs>
          </Demo>
          <Demo label='variant="nav" size="sm" · TabLink (routes)'>
            <Tabs defaultValue="0" variant="nav" size="sm">
              <TabsList aria-label="Kurslarim">
                {m.dashboardTabs.sub.map((label, i) => (
                  <TabsTrigger key={label} value={String(i)}>
                    {label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {m.dashboardTabs.sub.map((label, i) => (
                <TabsContent key={label} value={String(i)} className="text-13 text-subtle pt-3">
                  {label}
                </TabsContent>
              ))}
            </Tabs>
            <nav aria-label="TabLink" className="ml-auto flex gap-10">
              <TabLink active>
                <Link href="/ui#tabs">{t("nav.practiceMenu.labs")}</Link>
              </TabLink>
              <TabLink>
                <Link href="/ui#tabs">{t("nav.practiceMenu.servers")}</Link>
              </TabLink>
            </nav>
          </Demo>
        </Section>

        {/* ───────────── Segmented ───────────── */}
        <Section id="segmented" title="Segmented controls">
          <Demo label='variant="light" (CTF period)'>
            <SegmentedControl variant="light" defaultValue={m.ctfPeriods[0]} aria-label="Davr">
              {m.ctfPeriods.map((p) => (
                <SegmentedControlItem key={p} value={p}>
                  {p}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </Demo>
          <Demo label='variant="warning" (lesson sidebar)'>
            <SegmentedControl variant="warning" defaultValue="all" aria-label="Darslar">
              <SegmentedControlItem value="all">HAMMASI</SegmentedControlItem>
              <SegmentedControlItem value="labs">FAQAT LABLAR</SegmentedControlItem>
            </SegmentedControl>
          </Demo>
          <Demo label='SegmentedNav variant="tabs" (page tabs, links)'>
            <SegmentedNav aria-label="Sinflar">
              <SegmentedNavLink active>
                <Link href={routes.classes}>Faol (3)</Link>
              </SegmentedNavLink>
              <SegmentedNavLink>
                <Link href={`${routes.classes}?tab=archive`}>Arxiv (1)</Link>
              </SegmentedNavLink>
            </SegmentedNav>
          </Demo>
          <Demo label='SegmentedNav variant="gradient" (auth, links)' className="max-w-[420px]">
            <SegmentedNav variant="gradient" aria-label="Hisob" className="w-full">
              <SegmentedNavLink active>
                <Link href={routes.login}>{t("nav.login")}</Link>
              </SegmentedNavLink>
              <SegmentedNavLink>
                <Link href={routes.register}>{t("nav.register")}</Link>
              </SegmentedNavLink>
            </SegmentedNav>
          </Demo>
          <Demo label='variant="chip" (article tags)'>
            <SegmentedControl variant="chip" defaultValue="Barchasi" aria-label="Teglar">
              {["Barchasi", "#kubernetes", "#security", "#devops"].map((tag) => (
                <SegmentedControlItem key={tag} value={tag}>
                  {tag}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </Demo>
          <Demo label='variant="brand" (lab difficulty)'>
            <SegmentedControl variant="brand" defaultValue="Hammasi" aria-label="Qiyinlik">
              {["Hammasi", "Oson", "Oʻrta", "Qiyin"].map((level) => (
                <SegmentedControlItem key={level} value={level}>
                  {level}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </Demo>
          <Demo label='variant="track" (lab tracks, one row that scrolls)'>
            <SegmentedControl variant="track" defaultValue="Hammasi" aria-label="Yoʻnalish">
              {["Hammasi", "Kubernetes asoslari", "Bash skriptlar", "Git"].map((track) => (
                <SegmentedControlItem key={track} value={track}>
                  {track}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </Demo>
        </Section>

        {/* ───────────── Forms ───────────── */}
        <Section id="forms" title="Form controls">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-8">
            <Demo
              label="Field + Input (tone base · card) · Textarea"
              className="flex flex-col gap-4"
            >
              <Field label="Ism familiya">
                <Input defaultValue="[ISM FAMILIYA]" />
              </Field>
              <Field label="Email" hint="siz@misol.uz">
                <Input type="email" tone="card" placeholder="siz@misol.uz" />
              </Field>
              <Field label="Parol">
                <Input type="password" tone="card" size="md" placeholder="••••••••" />
              </Field>
              <Field label="Promokod">
                <Input placeholder="KUBESEC2026" disabled />
              </Field>
              <Field label="Xabar">
                <Textarea />
              </Field>
            </Demo>
            <Demo label="SearchInput · CheckboxOption · Switch" className="flex flex-col gap-4">
              <SearchInput
                label="Ism yoki email boʻyicha qidirish…"
                placeholder="Ism yoki email boʻyicha qidirish…"
              />
              <SearchInput
                label="Kurs qidirish"
                placeholder="Kurs qidirish"
                tone="card"
                size="lg"
                iconPosition="end"
              />
              <fieldset className="m-0 flex flex-col border-0 p-0">
                <legend className="text-12 tracking-8 text-subtle mb-1 font-semibold">TARIF</legend>
                {m.catalogFilters.plans.map((p, i) => (
                  <CheckboxOption key={p} label={p} shape="round" defaultChecked={i === 1} />
                ))}
              </fieldset>
              <fieldset className="m-0 flex flex-col border-0 p-0">
                <legend className="text-12 tracking-8 text-subtle mb-1 font-semibold">
                  SERTIFIKAT
                </legend>
                {m.catalogFilters.certs.map((c, i) => (
                  <CheckboxOption
                    key={c}
                    label={c}
                    tone="green"
                    size="md"
                    density="comfortable"
                    defaultChecked={i === 2}
                  />
                ))}
              </fieldset>
              {m.settingsToggles.map((tg, i) => (
                <div
                  key={tg.id}
                  className="border-line flex items-center justify-between gap-3 border-t py-3.5"
                >
                  <span className="flex flex-col gap-[3px]">
                    <span id={`sw-${tg.id}`} className="text-15 text-fg font-medium">
                      {tg.label}
                    </span>
                    <span className="text-13 text-subtle">{tg.description}</span>
                  </span>
                  <Switch aria-labelledby={`sw-${tg.id}`} defaultChecked={i < 2} />
                </div>
              ))}
            </Demo>
            <Demo label="OtpInput · RadioCard" className="flex flex-col gap-6">
              <OtpDemo digitLabel="Kod raqami" />
              <RadioCardGroup defaultValue="monthly" aria-label="MUDDAT">
                {m.checkoutPeriods.map((p) => (
                  <RadioCard
                    key={p.value}
                    value={p.value}
                    title={p.title}
                    description={p.description}
                  />
                ))}
              </RadioCardGroup>
            </Demo>
          </div>
        </Section>

        {/* ───────────── Progress ───────────── */}
        <Section id="progress" title="Progress">
          <Demo
            label="ProgressBar xs · sm · md · gradient"
            className="flex max-w-[480px] flex-col gap-4"
          >
            <ProgressBar value={34} size="xs" label="Kurs progressi" />
            <ProgressBar value={82} size="sm" label="Kurs progressi" />
            <ProgressBar value={12} size="md" label="Kurs progressi" />
            <ProgressBar value={50} fill="gradient" label="Kurs progressi" />
          </Demo>
          <Demo label="ProgressRing · StepProgress (exam green, home accent)">
            <ProgressRing value={75} highlighted />
            <ProgressRing value={9} />
            <div className="flex w-80 flex-col gap-3">
              <StepProgress
                label="Savollar"
                steps={Array.from({ length: 10 }, (_, i) =>
                  i < 2 ? "done" : i === 2 ? "current" : "todo",
                )}
              />
              <StepProgress label="Savollar" doneColor="accent" steps={m.homeQuiz.steps} />
            </div>
          </Demo>
        </Section>

        {/* ───────────── Avatars ───────────── */}
        <Section id="avatars" title="Avatars">
          <Demo label="Avatar 24 · 26 · 34 · 36 · 38 · 56 · 60 · 96 · placeholder">
            {AVATAR_SIZES.map((s) => (
              <Avatar
                key={s}
                size={s}
                initials={m.userInitials}
                label={`${t("common.profile")} ${s}`}
              />
            ))}
            <Avatar size={26} />
            <Avatar size={24} placeholderClassName="bg-line-accent" />
          </Demo>
          <Demo label="Monogram (teams)">
            <Monogram size={26} bg="var(--color-accent)" fg="var(--color-base)">
              PE
            </Monogram>
            <Monogram size={26} bg="var(--color-green-light)" fg="var(--color-base)">
              SO
            </Monogram>
            <Monogram size={40} bg="var(--color-warning)" fg="var(--color-base)">
              DV
            </Monogram>
          </Demo>
        </Section>

        {/* ───────────── Stats ───────────── */}
        <Section id="stats" title="Stat tiles">
          <Demo
            label="StatTile boxed (lg, md, delta, green)"
            className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4"
          >
            {m.leaderboardStats.map((s, i) => (
              <StatTile
                key={s.label}
                label={s.label}
                value={s.value}
                size={i % 2 ? "md" : "lg"}
                valueTone={i === 1 ? "green" : "fg"}
                delta={i === 0 ? "+[N]% bu oy" : undefined}
              />
            ))}
          </Demo>
          <Card tone="panel" className="flex flex-wrap gap-10 px-6 py-5">
            {m.leaderboardStats.map((s) => (
              <StatTile key={s.label} label={s.label} value={s.value} boxed={false} />
            ))}
          </Card>
          <Demo label="IconStat" className="grid max-w-[420px] grid-cols-2 gap-5">
            {m.activityStats.map((s, i) => {
              const Icon = [VideoIcon, TerminalIcon, CertificateIcon, BookIcon][i]!;
              return <IconStat key={s.label} icon={<Icon />} value={s.value} label={s.label} />;
            })}
          </Demo>
        </Section>

        {/* ───────────── Course cards ───────────── */}
        <Section id="courses" title="Course cards">
          <Demo
            label="HomeCourseCard"
            className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5"
          >
            {m.homeCourses.map((c) => (
              <HomeCourseCard
                key={c.title}
                href={routes.courses}
                title={c.title}
                tag={c.tag}
                tagColor={m.homeTagColor[c.tag] ?? "var(--color-accent)"}
                level={c.level}
                levelLabel={level(c.level)}
                hours={t("common.hours")}
                description={c.description}
                author="[MUALLIF]"
                moreLabel={t("common.more")}
              />
            ))}
          </Demo>
          <Demo
            label="CatalogCourseCard"
            className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5"
          >
            {m.catalogCourses.map((c) => (
              <CatalogCourseCard
                key={c.code}
                href={routes.courses}
                title={c.title}
                code={c.code}
                tag={c.tag}
                tagColor={c.tagColor}
                cover={c.cover}
                level={c.level}
                levelLabel={level(c.level)}
                hours={t("common.hours")}
                description={c.description}
                author="[MUALLIF]"
                moreLabel={t("common.more")}
              />
            ))}
          </Demo>
          <Demo
            label="DashboardCourseCard"
            className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5"
          >
            {m.dashboardCourses.map((c) => (
              <DashboardCourseCard
                key={c.title}
                href={routes.learn}
                title={c.title}
                plan={c.plan}
                level={c.level}
                levelLabel={level(c.level)}
                author="[MUALLIF]"
                progress={c.progress}
                progressLabel={`${c.title}: ${c.progress}%`}
              />
            ))}
          </Demo>
          <Demo
            label="RecommendationCard"
            className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4"
          >
            {m.recommendations.map((r) => (
              <RecommendationCard
                key={r.title}
                href={routes.learn}
                title={r.title}
                kind={r.kind}
                level={r.level}
                levelLabel={level(r.level)}
              />
            ))}
          </Demo>
        </Section>

        {/* ───────────── Accordion ───────────── */}
        <Section id="accordion" title="Modules & lessons">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] gap-8">
            <Demo label='ModuleAccordion variant="card" (course page)' className="flex flex-col">
              <ModuleAccordion defaultValue="m0">
                {m.courseModules.map((mod, i) => (
                  <ModuleItem
                    key={mod.title}
                    value={`m${i}`}
                    title={mod.title}
                    meta={`${mod.lessons.length} ta dars`}
                  >
                    {mod.lessons.map((l) => (
                      <LessonListItem
                        key={l.title}
                        kind={l.kind}
                        title={l.title}
                        duration={l.duration}
                      />
                    ))}
                  </ModuleItem>
                ))}
              </ModuleAccordion>
            </Demo>
            <Demo
              label='ModuleAccordion variant="sidebar" (lesson player)'
              className="flex flex-col"
            >
              <ModuleAccordion
                variant="sidebar"
                defaultValue="s1"
                className="rounded-card border-line bg-code border px-2"
              >
                {m.lessonModules.map((mod, i) => (
                  <ModuleItem
                    key={mod.title}
                    value={`s${i}`}
                    title={mod.title}
                    meta={`${mod.lessons.length} ta dars`}
                    progress={{ value: mod.progress, highlighted: mod.highlighted }}
                  >
                    {mod.lessons.map((l) => (
                      <LessonListItem
                        key={l.title}
                        variant="sidebar"
                        kind={l.kind}
                        title={l.title}
                        duration={l.duration}
                        done={l.done}
                        current={l.current}
                        doneLabel={t("common.done")}
                        asChild
                      >
                        <Link href="/ui#accordion" />
                      </LessonListItem>
                    ))}
                  </ModuleItem>
                ))}
              </ModuleAccordion>
            </Demo>
          </div>
        </Section>

        {/* ───────────── Terminal ───────────── */}
        <Section id="terminal" title="Terminal">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] gap-6">
            <Demo
              label='TerminalPanel tabStyle="mono" + TerminalOutput (static)'
              className="flex flex-col"
            >
              <TerminalPanel
                tabStyle="mono"
                tabs={[
                  { id: "terminal", label: "terminal" },
                  { id: "yaml", label: "privileged-pod.yaml" },
                ]}
                activeTab="terminal"
                status={<TerminalStatus dot="round">klaster tayyor</TerminalStatus>}
                className="rounded-card border-line-strong overflow-hidden border"
                bodyClassName="p-[18px]"
              >
                <TerminalOutput size="md">
                  <Prompt>student@lab:~$</Prompt> kubectl get ns team-a --show-labels{"\n"}
                  {"NAME     STATUS   AGE   LABELS\n"}
                  {"team-a   Active   2m    kubernetes.io/metadata.name=team-a\n"}
                  <Prompt>student@lab:~$</Prompt> kubectl apply -f privileged-pod.yaml -n team-a
                  {"\n"}
                  <Warn>Error from server (Forbidden): pods &quot;debug&quot; is forbidden:</Warn>
                  {"\n"}
                  <Warn>violates PodSecurity &quot;restricted:latest&quot;: privileged</Warn>
                  {"\n"}
                  <Prompt>student@lab:~$</Prompt> <Cursor />
                </TerminalOutput>
              </TerminalPanel>
            </Demo>
            <Demo
              label='TerminalPanel tabStyle="sans" · status glyph · boxed output'
              className="flex flex-col gap-4"
            >
              <TerminalPanel
                tabs={[{ id: "t1", label: "Terminal 1" }]}
                activeTab="t1"
                status={<TerminalStatus>klaster tayyor</TerminalStatus>}
                className="rounded-card border-line-strong overflow-hidden border"
                bodyClassName="p-[18px]"
              >
                <TerminalOutput size="lg">
                  <Prompt>student@exam:~$</Prompt> kubectl get ns team-a --show-labels{"\n"}
                  {"NAME     STATUS   AGE   LABELS\n"}
                  {"team-a   Active   9m    pod-security.kubernetes.io/enforce="}
                  <Hl>baseline</Hl>
                </TerminalOutput>
              </TerminalPanel>
              <TerminalOutput boxed size="sm">
                <Prompt>$</Prompt> kubesec lab start pod-security-03{"\n"}
                <Ok>✓ klaster tayyor (3 node)</Ok>
                {"\n"}
                <Prompt>$</Prompt> kubectl get page / <Comment># bosh sahifa</Comment>
                {"\n"}
                <Good>{"home   Ready    ∞"}</Good>
              </TerminalOutput>
            </Demo>
          </div>
          <Demo
            label="XtermTerminal on the mock socket — try: kubectl get ns team-a --show-labels"
            className="flex flex-col"
          >
            <LiveTerminal label="Lab terminali" addTabLabel="Yangi terminal" />
          </Demo>
        </Section>

        {/* ───────────── Quiz ───────────── */}
        <Section id="quiz" title="Quiz">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-8">
            <Demo label='QuizOption size="sm" with result (home demo)' className="flex flex-col">
              <QuizDemo progressLabel="Savollar" />
            </Demo>
            <Demo label='QuizOption size="md" (exam)' className="flex max-w-[420px] flex-col">
              <QuizOptions defaultValue="baseline" aria-label="Javob">
                {m.examOptions.map((o) => (
                  <QuizOption key={o} value={o}>
                    {o}
                  </QuizOption>
                ))}
              </QuizOptions>
            </Demo>
          </div>
        </Section>

        {/* ───────────── Tables ───────────── */}
        <Section id="tables" title="Data tables">
          <Demo label='DataTable variant="admin" + PagerSimple' className="flex flex-col gap-4">
            <DataTable
              caption="Foydalanuvchilar"
              columns={userColumns}
              rows={m.adminUsers}
              rowKey={(_, i) => String(i)}
              minWidth={820}
            />
            <PagerSimple
              summary="1–20 / [N]"
              previous={(cls) => (
                <Link href="/ui#tables" className={cls}>
                  ← {t("common.previous")}
                </Link>
              )}
              next={(cls) => (
                <Link href="/ui#tables" className={cls}>
                  {t("common.next")} →
                </Link>
              )}
            />
          </Demo>
          <Demo label='DataTable variant="leaderboard"' className="flex flex-col">
            <DataTable
              variant="leaderboard"
              caption="Reyting"
              columns={boardColumns}
              rows={m.leaderboardRows}
              rowKey={(r, i) => `${r.rank}-${i}`}
              rowClassName={(r) => (r.you ? "bg-accent-soft" : undefined)}
            />
          </Demo>
        </Section>

        {/* ───────────── Heatmap ───────────── */}
        <Section id="heatmap" title="Activity heatmap">
          <div className="flex flex-wrap gap-10">
            <Demo label='layout="month"' className="flex w-[260px] flex-col gap-3">
              <ActivityHeatmap levels={m.monthActivity} label="Dekabr 2026 faolligi" />
              <span className="text-12 text-subtle">
                Har bir katak — bir kun. Toʻqroq rang = koʻproq faollik.
              </span>
            </Demo>
            <Demo label='layout="half-year"' className="flex min-w-[320px] flex-1 flex-col">
              <ActivityHeatmap levels={m.halfYearActivity} layout="half-year" label="Faollik" />
            </Demo>
          </div>
        </Section>

        {/* ───────────── Pricing ───────────── */}
        <Section id="pricing" title="Pricing & FAQ">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
            {m.pricingPlans.map((p) => (
              <PricingCard
                key={p.name}
                name={p.name}
                price={p.price}
                features={p.features}
                featured={p.featured}
                featuredLabel="Tavsiya etiladi"
                action={
                  <Button asChild size="block" variant={p.featured ? "gradient" : "outline"}>
                    <Link href={routes.register}>{p.cta}</Link>
                  </Button>
                }
              />
            ))}
          </div>
          <div className="flex max-w-[760px] flex-col gap-3">
            {m.faq.map((f) => (
              <FaqItem key={f.q} question={f.q}>
                {f.a}
              </FaqItem>
            ))}
          </div>
        </Section>

        {/* ───────────── Feedback ───────────── */}
        <Section id="feedback" title="Empty state, dialog, tooltip">
          <EmptyState
            command="kubectl get courses --selector=…"
            title={t("empty.title")}
            action={
              <Button variant="outline" size="md">
                {t("empty.reset")}
              </Button>
            }
          />
          <Demo label="Tooltip on an icon button (hover or focus)">
            <Tooltip content={t("nav.notifications")}>
              <IconButton aria-label={t("nav.notifications")}>
                <BellIcon />
              </IconButton>
            </Tooltip>
            <span className="text-13 text-subtle">
              Dialog: see “Labni toʻxtatish” in the live terminal above.
            </span>
          </Demo>
        </Section>

        {/* ───────────── Menus ───────────── */}
        <Section id="menus" title="Dropdown menus">
          <Demo label='look="select" · look="chip" · look="nav"'>
            <DropdownMenu>
              <DropdownMenuTrigger>{m.dropdowns.courses[0]}</DropdownMenuTrigger>
              <DropdownMenuContent>
                {m.dropdowns.courses.map((c) => (
                  <DropdownMenuItem key={c}>{c}</DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger>{m.dropdowns.sort[0]}</DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup value={m.dropdowns.sort[0]}>
                  {m.dropdowns.sort.map((s) => (
                    <DropdownMenuRadioItem key={s} value={s}>
                      {s}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger look="chip" aria-label="Oy">
                {m.dropdowns.monthShort}
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup value={m.dropdowns.months[11]}>
                  {m.dropdowns.months.map((mo) => (
                    <DropdownMenuRadioItem key={mo} value={mo}>
                      {mo}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger look="chip" aria-label="Yil">
                {m.dropdowns.years[1]}
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup value={m.dropdowns.years[1]}>
                  {m.dropdowns.years.map((y) => (
                    <DropdownMenuRadioItem key={y} value={y}>
                      {y}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger look="nav">{t("nav.learn")}</DropdownMenuTrigger>
              <DropdownMenuContent>
                {(["courses", "paths", "docs", "articles"] as const).map((k) => (
                  <DropdownMenuItem key={k}>{t(`nav.learnMenu.${k}`)}</DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </Demo>
        </Section>

        {/* ───────────── Navigation ───────────── */}
        <Section id="navigation" title="Pagination & breadcrumb">
          <Pagination
            page={1}
            pageCount={3}
            label={t("common.pagination")}
            previousLabel={t("common.previous")}
            nextLabel={t("common.next")}
            pageLabel={(n) => t("common.page", { n })}
            renderLink={(n, children, props) => (
              <Link key={n + String(children)} href={`/ui?page=${n}#navigation`} {...props}>
                {children}
              </Link>
            )}
          />
          <Breadcrumb
            label={t("common.breadcrumb")}
            items={[
              { label: t("nav.learnMenu.courses"), href: routes.courses },
              { label: "Pod Security Standards" },
            ]}
          />
          <Breadcrumb
            label={t("common.breadcrumb")}
            separator="slash"
            items={[
              { label: t("nav.learnMenu.docs"), href: routes.docs },
              { label: "Kubernetes asoslari", href: routes.docs },
              { label: "Pod nima?" },
            ]}
          />
        </Section>

        {/* ───────────── Certificates & notifications ───────────── */}
        <Section id="certificates" title="Certificates & notifications">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
            {[false, true].map((compact) => (
              <CertificateCard
                key={String(compact)}
                compact={compact}
                title={m.certificate.title}
                meta={m.certificate.meta}
                verifiedLabel={m.certificate.verified}
                actions={
                  compact ? (
                    <>
                      <Link href="/ui#certificates">{m.certificate.pdf}</Link>
                      <Link href="/ui#certificates">{m.certificate.share}</Link>
                    </>
                  ) : (
                    <>
                      <Button asChild variant="gradient" size="sm">
                        <Link href="/ui#certificates">{m.certificate.pdf}</Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link href="/ui#certificates">{m.certificate.share}</Link>
                      </Button>
                    </>
                  )
                }
              />
            ))}
          </div>
          <Card radius="xl" className="overflow-hidden">
            <ul className="m-0 list-none p-0">
              {m.notifications.map((n, i) => (
                <NotificationItem
                  key={n.title}
                  title={n.title}
                  description={n.description}
                  date="[SANA]"
                  dateTone={i === 0 ? "green" : i === 1 ? "blue" : "muted"}
                  unread={n.unread}
                  unreadLabel={t("common.unread")}
                />
              ))}
            </ul>
          </Card>
        </Section>

        {/* ───────────── Layout ───────────── */}
        <Section id="layout" title="Layout">
          <Demo label="PublicHeader — signed out · signed in" className="flex flex-col gap-4">
            <div className="rounded-card border-line overflow-hidden border">
              <PublicHeader {...publicHeader} />
            </div>
            <div className="rounded-card border-line overflow-hidden border">
              <PublicHeader
                {...publicHeader}
                user={{
                  initials: m.userInitials,
                  href: routes.profile,
                  label: t("common.profile"),
                }}
              />
            </div>
          </Demo>
          <Demo label="AppHeader (pill nav scrolls sideways when narrow)" className="flex flex-col">
            <div className="rounded-card border-line overflow-hidden border">
              <AppHeader {...appHeader} />
            </div>
          </Demo>
          <Demo label="FocusHeader + FocusTitle (exam)" className="flex flex-col">
            <div className="rounded-card border-line overflow-hidden border">
              <FocusHeader
                start={
                  <FocusTitle
                    href={routes.learn}
                    linkLabel={t("common.cabinet")}
                    title="Pod Security Standards — yakuniy imtihon"
                  />
                }
                end={
                  <>
                    <span className="text-15 text-fg font-mono">⏱ [MM:SS]</span>
                    <Button variant="danger-outline" size="compact">
                      ■ Yakunlash
                    </Button>
                  </>
                }
              />
            </div>
          </Demo>
          <Demo label="AdminSidebar (drawer below lg) + AdminPageHeader" className="flex flex-col">
            <div className="rounded-card border-line flex h-[640px] flex-col overflow-hidden border lg:flex-row">
              <AdminSidebar
                items={m.adminNav.map((n) => ({
                  ...n,
                  href: `/ui?admin=${encodeURIComponent(n.href)}#layout`,
                }))}
                activeHref={`/ui?admin=${encodeURIComponent("/users")}#layout`}
                homeHref="/ui#layout"
                homeLabel={t("common.logoHome")}
                navLabel={t("nav.label")}
                badgeLabel="Admin"
                user={{ initials: m.userInitials, name: "[ISM]", role: "Super admin" }}
                menu={{ open: t("common.menuOpen"), close: t("common.menuClose") }}
              />
              <div className="flex-1 p-8">
                <AdminPageHeader
                  title="Foydalanuvchilar"
                  subtitle="[N] ta foydalanuvchi"
                  actions={
                    <>
                      <Button variant="outline" className="px-[22px]">
                        Eksport (CSV)
                      </Button>
                      <Button>+ Foydalanuvchi qoʻshish</Button>
                    </>
                  }
                />
              </div>
            </div>
          </Demo>
          <Demo label="PublicFooter" className="flex flex-col">
            <div className="rounded-card border-line overflow-hidden border">
              <PublicFooter {...footer} />
            </div>
          </Demo>
        </Section>
      </Container>
    </main>
  );
}
