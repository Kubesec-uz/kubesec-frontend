import {
  Avatar,
  Button,
  CountUp,
  Eyebrow,
  HomeCourseCard,
  Monogram,
  Ok,
  Prompt,
  Reveal,
  Stagger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TerminalOutput,
} from "@kubesec/ui";
import type { Schemas } from "@kubesec/api-client";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { HeroDemo, heroTiming } from "@/components/home/hero-demo";
import { loadOptional } from "@/lib/api";
import { courseLevel, pathTag, tagColor } from "@/lib/catalog";
import { contentLang } from "@/lib/content-lang";
import { homeFigures, homeQuotes, homeTeams, proofAvatars, proofTopics } from "@/lib/content/home";
import { formatters } from "@/lib/format";
import { routes } from "@/lib/routes";

const TABS = ["top", "career", "paths", "cert"] as const;
type HomeTab = (typeof TABS)[number];

type HomeCard = {
  key: string;
  href: string;
  title: string;
  tag: Schemas["CourseTag"];
  level: number;
  description: string;
  author?: string | null;
  videoSeconds?: number;
};

/** The course tabs and the top of the board. The page also works while the API is down. */
async function loadHome() {
  const [courses, paths, board] = await Promise.all([
    loadOptional((api) =>
      api.GET("/api/v1/courses", { params: { query: { featured: true, limit: 5 } } }),
    ),
    loadOptional((api) => api.GET("/api/v1/paths")),
    loadOptional((api) =>
      api.GET("/api/v1/leaderboard", { params: { query: { period: "all", limit: 3 } } }),
    ),
  ]);
  const pathCards = (kind: Schemas["PathKind"]): HomeCard[] =>
    (paths ?? [])
      .filter((path) => path.kind === kind)
      .map((path) => ({
        key: path.id,
        href: path.courseSlug ? `${routes.courses}/${path.courseSlug}` : routes.courses,
        title: path.title,
        tag: pathTag[kind],
        level: path.level,
        description: path.description,
      }));
  const cards: Record<HomeTab, HomeCard[]> = {
    top: (courses?.items ?? []).map((course) => ({
      key: course.id,
      href: `${routes.courses}/${course.slug}`,
      ...course,
    })),
    career: pathCards("career"),
    paths: pathCards("path"),
    cert: pathCards("cert"),
  };
  return { cards, board: board?.items ?? [] };
}

/** Main.dc.html */
export default async function HomePage() {
  const t = await getTranslations("home");
  const tc = await getTranslations("common");
  const f = formatters(await getLocale());
  const checks = t.raw("checks") as string[];
  const { cards, board } = await loadHome();

  return (
    <main>
      {/* ── Hero ── */}
      {/* The reference design/index.html: text rises in turn, then the lab window (HeroDemo). */}
      <section className="hero-grid">
        <div className="max-w-narrow mx-auto box-content flex flex-col items-center gap-[22px] px-6 pt-[72px] text-center">
          <span
            className="hero-up rounded-pill border-line-accent bg-overlay-hero-pill text-13 text-accent-hover border px-3.5 py-[7px] font-mono"
            style={heroTiming("0s", { dur: "0.4s" })}
          >
            {t("pill")}
          </span>
          <h1
            className="hero-up font-heading text-72 text-fg m-0 max-w-[960px] leading-[1.02] font-bold tracking-tight"
            style={heroTiming("0.1s")}
          >
            {t("titleLine1")}
            <br />
            <span className="text-gradient-cta">{t("titleLine2")}</span>
          </h1>
          <p
            className="hero-up text-20 text-muted m-0 max-w-[640px] leading-[1.6]"
            style={heroTiming("0.2s")}
          >
            {t("lead")}
          </p>
          <div
            className="hero-up mt-1.5 flex flex-wrap justify-center gap-3.5"
            style={heroTiming("0.3s")}
          >
            <Button asChild size="xl" className="shadow-cta-glow">
              <Link href={routes.register}>{t("start")}</Link>
            </Button>
            <Button asChild size="xl" variant="outline" className="px-[28px] font-medium">
              <Link href={routes.courses}>{t("findPath")}</Link>
            </Button>
          </div>
          <ul
            className="hero-up text-14 text-muted m-0 flex list-none flex-wrap justify-center gap-[22px] p-0"
            style={heroTiming("0.4s")}
          >
            {checks.map((check) => (
              <li key={check} className="flex items-center gap-[7px]">
                <span
                  aria-hidden="true"
                  className="bg-green text-11 flex size-[18px] items-center justify-center rounded-full text-base font-bold"
                >
                  ✓
                </span>
                {check}
              </li>
            ))}
          </ul>

          <HeroDemo />
        </div>
      </section>

      {/* ── Social proof ── */}
      <section className="border-line bg-surface border-y">
        <Stagger
          when="visible"
          className="max-w-narrow mx-auto box-content flex flex-wrap items-center justify-between gap-5 px-6 py-5"
        >
          <div className="flex items-center gap-3.5">
            <div aria-hidden="true" className="flex">
              {proofAvatars.map((color, i) => (
                <span
                  key={color}
                  className="border-surface size-[38px] rounded-full border-2"
                  style={{ backgroundColor: color, marginLeft: i ? -10 : 0 }}
                />
              ))}
            </div>
            <span className="text-15 text-body-alt">
              <b className="font-semibold">{t("proof.students", { n: homeFigures.students })}</b>{" "}
              {t("proof.studentsText")}
            </span>
          </div>
          <ul className="text-13 text-subtle m-0 flex list-none flex-wrap gap-7 p-0 font-mono">
            {proofTopics.map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </ul>
          <span className="text-15 text-body-alt">
            <span aria-hidden="true" className="text-warning">
              ★★★★★
            </span>{" "}
            {t("proof.rating", { rating: homeFigures.rating })}
          </span>
        </Stagger>
      </section>

      {/* ── Courses ── */}
      <section className="bg-gradient-home-section-green">
        <div className="max-w-narrow mx-auto box-content flex flex-col items-center gap-9 px-6 py-24">
          <Reveal className="flex flex-col items-center gap-3.5 text-center">
            <h2 className="font-heading text-44 text-fg m-0 font-bold">{t("courses.title")}</h2>
            <p className="text-17 text-muted m-0">{t("courses.lead")}</p>
            <Button asChild size="lg">
              <Link href={routes.courses}>{t("courses.cta")}</Link>
            </Button>
          </Reveal>
          <Tabs defaultValue="top" className="flex w-full flex-col items-center gap-9">
            <TabsList aria-label={t("courses.tabsLabel")}>
              {TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {t(`courses.tabs.${tab}`)}
                </TabsTrigger>
              ))}
            </TabsList>
            {TABS.map((tab) => (
              <Reveal key={tab} asChild stagger>
                <TabsContent
                  value={tab}
                  className="grid w-full grid-cols-[repeat(auto-fill,minmax(min(340px,100%),1fr))] gap-6"
                >
                  {cards[tab].map((card) => (
                    <HomeCourseCard
                      key={card.key}
                      href={card.href}
                      title={card.title}
                      contentLang={contentLang(card)}
                      tag={tc(`tags.${card.tag}`)}
                      tagColor={tagColor[card.tag]}
                      level={courseLevel(card.level)}
                      levelLabel={tc(`levels.${courseLevel(card.level)}`)}
                      hours={
                        card.videoSeconds ? tc("hours", { n: f.hours(card.videoSeconds) }) : null
                      }
                      description={card.description}
                      author={card.author}
                      moreLabel={tc("more")}
                    />
                  ))}
                  <Link
                    href={routes.courses}
                    className="rounded-card border-line-stronger font-heading text-22 text-fg hover:text-fg mt-[26px] flex min-h-[222px] flex-col items-center justify-center gap-2.5 border border-dashed font-bold"
                  >
                    {t("courses.all")}
                    <span aria-hidden="true" className="text-28 text-accent">
                      →
                    </span>
                  </Link>
                </TabsContent>
              </Reveal>
            ))}
          </Tabs>
        </div>
      </section>

      {/* ── Labs + CTF ── */}
      <section className="border-line border-t">
        <Stagger
          when="visible"
          className="max-w-narrow mx-auto box-content grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-6 px-6 py-24"
        >
          <article className="rounded-card-large border-line-accent bg-gradient-home-labs-card flex flex-col gap-4 border p-9">
            <Eyebrow>{t("labs.eyebrow")}</Eyebrow>
            <h3 className="font-heading text-32 text-fg m-0 leading-[1.15] font-bold">
              {t("labs.title")}
            </h3>
            <p className="text-16 text-muted m-0 leading-[1.6]">{t("labs.text")}</p>
            <Button asChild size="md" className="self-start">
              <Link href={routes.play}>{t("labs.cta")}</Link>
            </Button>
            <TerminalOutput boxed size="sm" className="mt-2">
              <Prompt>$</Prompt> kubesec lab start pod-security-03{"\n"}
              <Ok>✓ {t("labs.terminalReady")}</Ok>
              {"\n"}
              <Ok>✓ {t("labs.terminalKubeconfig")}</Ok>
            </TerminalOutput>
          </article>
          <article className="rounded-card-large border-line-ctf bg-gradient-home-ctf-card flex flex-col gap-4 border p-9">
            <Eyebrow tone="warning">{t("ctf.eyebrow")}</Eyebrow>
            <h3 className="font-heading text-32 text-fg m-0 leading-[1.15] font-bold">
              {t("ctf.title")}
            </h3>
            <p className="text-16 text-muted m-0 leading-[1.6]">{t("ctf.text")}</p>
            <Button
              asChild
              size="md"
              variant="outline"
              className="border-line-warning hover:border-warning self-start px-[22px] font-medium"
            >
              <Link href={routes.ctf}>{t("ctf.cta")}</Link>
            </Button>
            {board.length > 0 ? (
              <ol className="border-line bg-code m-0 mt-2 list-none rounded-lg border p-1.5">
                {board.map(({ rank, userId, displayName, kube }) => (
                  <li
                    key={userId}
                    className={`rounded-input text-14 flex items-center justify-between px-3 py-2.5 ${rank === 1 ? "bg-warning-soft" : ""}`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`text-13 font-mono font-semibold ${rank === 1 ? "text-warning" : "text-subtle"}`}
                      >
                        #{rank}
                      </span>
                      <span className="text-body-alt">{displayName ?? tc("anonymous")}</span>
                    </span>
                    <span className="text-13 text-green-light font-mono font-medium">
                      {t.rich("ctf.score", {
                        n: f.number(kube),
                        count: () => <CountUp value={kube} locale={f.intl} />,
                      })}
                    </span>
                  </li>
                ))}
              </ol>
            ) : null}
          </article>
        </Stagger>
      </section>

      {/* ── For companies ── */}
      <section className="border-line bg-surface border-t">
        <Stagger
          when="visible"
          className="max-w-narrow mx-auto box-content flex flex-wrap items-center gap-14 px-6 py-24"
        >
          <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-[18px]">
            <Eyebrow>{t("business.eyebrow")}</Eyebrow>
            <h2 className="font-heading text-42 text-fg m-0 leading-[1.12] font-bold">
              {t("business.titleStart")}
              <span className="text-green-light">{t("business.titleAccent")}</span>
            </h2>
            <p className="text-17 text-muted m-0 leading-[1.6]">{t("business.text")}</p>
            <div className="mt-1.5 flex flex-wrap gap-3">
              <Button asChild size="lg" className="px-[25px] py-[13px]">
                <Link href={routes.pricing}>{t("business.plans")}</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href={`${routes.about}#contact`}>{t("business.demo")}</Link>
              </Button>
            </div>
          </div>
          <div className="border-line-strong bg-base box-content min-w-0 flex-[1_1_480px] rounded-xl border p-5">
            <div className="mb-3.5 flex items-center justify-between">
              <span id="home-teams" className="font-heading text-20 text-fg font-bold">
                {t("business.teams")}
              </span>
              <span className="bg-brand text-13 rounded-sm px-3.5 py-2 font-semibold text-white">
                {t("business.createTeam")}
              </span>
            </div>
            {/* The design draws flex rows (2:1:2, min-content widths), not a table layout: the
                ARIA table roles keep the table semantics on that exact layout. */}
            <div
              role="table"
              aria-labelledby="home-teams"
              className="border-line overflow-hidden rounded-md border"
            >
              <div role="rowgroup">
                <div role="row" className="bg-surface text-12 text-subtle flex px-3.5 py-2.5">
                  <span role="columnheader" className="flex-[2]">
                    {t("business.colName")}
                  </span>
                  <span role="columnheader" className="flex-1">
                    {t("business.colMembers")}
                  </span>
                  <span role="columnheader" className="flex-[2]">
                    {t("business.colCourses")}
                  </span>
                </div>
              </div>
              <div role="rowgroup">
                {homeTeams.map((team) => (
                  <div
                    key={team.abbr}
                    role="row"
                    className="border-line text-13 flex items-center border-t px-3.5 py-3"
                  >
                    <span role="cell" className="text-body-alt flex flex-[2] items-center gap-2.5">
                      <Monogram size={26} bg={team.color} fg="var(--color-base)">
                        {team.abbr}
                      </Monogram>
                      {t(`business.sample.${team.key}.name`)}
                    </span>
                    <span role="cell" className="text-subtle flex-1">
                      {t("business.members", { n: homeFigures.teamMembers })}
                    </span>
                    <span role="cell" className="flex flex-[2] gap-1.5">
                      <span className="border-line-strong text-11 text-body rounded-xs border px-2 py-[3px]">
                        {t(`business.sample.${team.key}.course`)}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Stagger>
      </section>

      {/* ── Testimonials (placeholders until real reviews exist) ── */}
      <section className="border-line border-t">
        <div className="max-w-narrow mx-auto box-content flex flex-col gap-10 px-6 py-24">
          <Reveal asChild>
            <h2 className="font-heading text-40 text-fg m-0 text-center font-bold">
              {t("quotes.title")}
            </h2>
          </Reveal>
          <Stagger
            when="visible"
            className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-5"
          >
            {homeQuotes.map((n) => (
              <figure
                key={n}
                className="rounded-card border-line-strong bg-surface m-0 flex flex-col gap-4 border p-[26px]"
              >
                <span aria-hidden="true" className="text-warning tracking-[2px]">
                  ★★★★★
                </span>
                <blockquote className="text-15 text-body m-0 leading-[1.65]">
                  {t("quotes.text")}
                </blockquote>
                <figcaption className="flex items-center gap-3">
                  <Avatar size={38} />
                  <span className="flex flex-col">
                    <span className="text-15 text-fg font-semibold">{t("quotes.name")}</span>
                    <span className="text-13 text-subtle">{t("quotes.role")}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ── Closing call to action ── */}
      <section className="px-6 pb-24">
        <Reveal className="max-w-narrow rounded-xxxl border-line-accent bg-home-cta mx-auto box-content flex flex-col items-center gap-[18px] border px-10 py-16 text-center">
          <h2 className="font-heading text-44 text-fg m-0 max-w-[760px] font-bold">
            {t("cta.title")}
          </h2>
          <p className="text-17 text-muted m-0">{t("cta.text")}</p>
          <Button asChild size="xl">
            <Link href={routes.register}>{t("cta.button")}</Link>
          </Button>
        </Reveal>
      </section>
    </main>
  );
}
