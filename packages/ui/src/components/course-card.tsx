import { AppLink } from "./navigation";
import type { ReactNode } from "react";
import { UserIcon } from "../icons";
import { cn } from "../lib/cn";
import { levelGlyphs, type CourseLevel } from "../lib/level";
import { Avatar } from "./avatar";
import { ProgressBar } from "./progress";
import { Tag } from "./badge";

/** Three small bars (8×10): the home page's level indicator. */
export function LevelMeter({ level, className }: { level: CourseLevel; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex gap-0.5", className)}>
      {[1, 2, 3].map((n) => (
        <span
          key={n}
          className={cn("h-2.5 w-2 rounded-[2px]", n <= level ? "bg-fg" : "bg-line-stronger")}
        />
      ))}
    </span>
  );
}

function PlayDisc({ size }: { size: 34 | 40 }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-line text-fg flex shrink-0 items-center justify-center rounded-full",
        size === 40 ? "text-14 size-10" : "text-11 size-[34px]",
      )}
    >
      ▶
    </span>
  );
}

const cardLink = "group flex flex-col text-body-alt hover:text-body-alt";

type CommonProps = {
  href: string;
  title: string;
  /**
   * The language of the course's own texts (title, description, author), when it differs
   * from the page's: courses are user content, in Uzbek until they are translated (WCAG 3.1.2).
   * The card's labels stay in the page's language.
   */
  contentLang?: string;
  /** Translated level name, e.g. "O'rta". */
  levelLabel: string;
  level: CourseLevel;
  className?: string;
};

/** Course catalog card (/courses): gradient cover with code, then details. */
export function CatalogCourseCard({
  href,
  title,
  code,
  tag,
  tagColor,
  cover,
  level,
  levelLabel,
  hours,
  description,
  author,
  moreLabel,
  contentLang,
  className,
}: CommonProps & {
  code: string;
  tag: string;
  /** Tag fill colour (design data per tag). */
  tagColor: string;
  /** CSS background for the cover, e.g. "var(--gradient-cover-navy)". */
  cover: string;
  hours: ReactNode;
  description: string;
  author: ReactNode;
  /** "Batafsil →" */
  moreLabel: ReactNode;
}) {
  return (
    <AppLink
      href={href}
      className={cn(cardLink, "rounded-card border-line-strong bg-surface lift border", className)}
    >
      {/* 15px = the card's 16px corner inside its 1px border, what overflow-hidden used to clip. */}
      <div
        className="relative flex h-[178px] items-end rounded-t-[15px] p-3.5"
        style={{ background: cover }}
      >
        <Tag variant="solid" fill={tagColor} className="absolute top-3 left-3">
          {tag}
        </Tag>
        <span className="text-26 text-overlay-play-button font-mono font-bold">{code}</span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex justify-between gap-2.5">
          <h3
            lang={contentLang}
            className="font-heading text-18 text-fg m-0 leading-[1.3] font-bold"
          >
            {title}
          </h3>
          <PlayDisc size={34} />
        </div>
        <div className="text-12 text-muted flex gap-3.5">
          <span>
            <span aria-hidden="true">{levelGlyphs(level)} </span>
            {levelLabel}
          </span>
          {hours ? <span>⏱ {hours}</span> : null}
        </div>
        <p lang={contentLang} className="text-13 text-muted m-0 leading-[1.55]">
          {description}
        </p>
        <div className="text-13 mt-auto flex items-center justify-between pt-2">
          <span lang={contentLang} className="text-body-alt flex items-center gap-2">
            {author ? <Avatar size={24} /> : null}
            {author}
          </span>
          <span className="text-accent">{moreLabel}</span>
        </div>
      </div>
    </AppLink>
  );
}

/** Home page card: coloured tab label above a card with a cut top-left corner. */
export function HomeCourseCard({
  href,
  title,
  tag,
  tagColor,
  level,
  levelLabel,
  hours,
  description,
  author,
  moreLabel,
  contentLang,
  className,
}: CommonProps & {
  tag: string;
  tagColor: string;
  hours: ReactNode;
  description: string;
  author: ReactNode;
  moreLabel: ReactNode;
}) {
  return (
    <div className={cn("lift-group flex flex-col", className)}>
      <span
        className="text-12 ml-1 self-start rounded-t-sm px-2.5 py-[5px] text-base font-semibold"
        style={{ backgroundColor: tagColor }}
      >
        {tag}
      </span>
      <AppLink
        href={href}
        className={cn(
          cardLink,
          "border-line-strong bg-surface lift-layer flex-1 gap-3 rounded-[0_16px_16px_16px] border p-[22px]",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <h3
            lang={contentLang}
            className="font-heading text-20 text-fg m-0 leading-[1.25] font-bold"
          >
            {title}
          </h3>
          <PlayDisc size={40} />
        </div>
        <div className="text-13 text-muted flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <LevelMeter level={level} />
            {levelLabel}
          </span>
          {hours ? <span>⏱ {hours}</span> : null}
        </div>
        <p lang={contentLang} className="text-14 text-muted m-0 leading-[1.6]">
          {description}
        </p>
        <div className="text-14 mt-auto flex items-center justify-between pt-2.5">
          <span lang={contentLang} className="text-body-alt flex items-center gap-2">
            <Avatar size={26} />
            {author}
          </span>
          <span className="text-accent font-medium">{moreLabel}</span>
        </div>
      </AppLink>
    </div>
  );
}

/** Dashboard "my courses" card with plan tag, author, level and a flush progress bar. */
export function DashboardCourseCard({
  href,
  title,
  plan,
  level,
  levelLabel,
  author,
  progress,
  progressLabel,
  contentLang,
  className,
}: CommonProps & {
  /** "PRO" / "BEPUL" */
  plan: string;
  author: ReactNode;
  /** 0–100 */
  progress: number;
  /** Accessible name of the progress bar. */
  progressLabel: string;
}) {
  return (
    <AppLink
      href={href}
      className={cn(cardLink, "rounded-card border-line-strong bg-surface lift border", className)}
    >
      <div className="flex flex-1 flex-col gap-3.5 p-[18px]">
        <div className="flex items-center justify-between">
          <Tag variant="accent">{plan}</Tag>
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="border-line-stronger text-10 text-fg box-content flex size-[30px] items-center justify-center rounded-full border">
              ▶
            </span>
            <span className="border-line-stronger text-12 text-fg box-content flex size-[30px] items-center justify-center rounded-full border">
              ⌑
            </span>
          </span>
        </div>
        <h3
          lang={contentLang}
          className="font-heading text-18 text-fg m-0 min-h-[46px] leading-[1.3] font-bold"
        >
          {title}
        </h3>
        <div className="text-13 text-muted flex flex-col gap-1.5">
          {author ? (
            <span lang={contentLang} className="flex items-center gap-1.5">
              <UserIcon className="text-subtle" />
              {author}
            </span>
          ) : null}
          <span>
            <span aria-hidden="true">{levelGlyphs(level)} </span>
            {levelLabel}
          </span>
        </div>
      </div>
      {/* The card no longer clips (the lift shadow would be cut): this 15px strip clips the bar
          with the card's inner corner instead; it reaches 10px into the transparent area above. */}
      <div className="-mt-2.5 flex h-[15px] items-end overflow-hidden rounded-b-[15px]">
        <ProgressBar value={progress} size="sm" shape="flush" label={progressLabel} />
      </div>
    </AppLink>
  );
}

/** "Siz uchun tavsiyalar" card: kind tag, title, level. */
export function RecommendationCard({
  href,
  title,
  kind,
  level,
  levelLabel,
  contentLang,
  className,
}: CommonProps & {
  /** "KURS", "LAB", "O'QUV YO'LI" */
  kind: string;
}) {
  return (
    <AppLink
      href={href}
      className={cn(
        cardLink,
        "border-line-strong bg-base lift gap-3 rounded-lg border p-4",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <Tag variant="outline">{kind}</Tag>
        <span
          aria-hidden="true"
          className="border-line-stronger text-10 text-fg box-content flex size-[30px] items-center justify-center rounded-full border"
        >
          ▶
        </span>
      </div>
      <h3
        lang={contentLang}
        className="text-15 text-fg m-0 min-h-[42px] leading-[1.4] font-semibold"
      >
        {title}
      </h3>
      <span className="text-13 text-muted">
        <span aria-hidden="true">{levelGlyphs(level)} </span>
        {levelLabel}
      </span>
    </AppLink>
  );
}
