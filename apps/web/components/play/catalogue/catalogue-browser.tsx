"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  LockIcon,
  PracticeIcon,
  ProgressBar,
  Reveal,
  SearchInput,
  SegmentedControl,
  SegmentedControlItem,
  useFlip,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
// next/navigation on purpose: history.replaceState needs the address with its language prefix.
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EmptyResetButton, EmptyResults } from "@/components/empty-results";
import { contentLang } from "@/lib/content-lang";
import { routes } from "@/lib/routes";
import { ActiveLab } from "./active-lab";
import {
  DIFFICULTIES,
  filterQuery,
  matches,
  narrows,
  NO_FILTERS,
  readFilters,
  STATUSES,
  type CatalogueLab,
  type Filters,
  type Track,
} from "./filters";
import { LabCard } from "./lab-card";
import { MACHINE_TRACKS, TRACK_STYLE } from "./track-style";

/** Cards a track shows before "Hammasi (N)". */
const FIRST = 4;
/** The search goes into the address this long after the last key. */
const TYPING_MS = 300;
const ALL = "all";

/**
 * The catalogue below the tabs (the v2.4 Labs board): the live session, search, difficulty, status
 * and track filters (all in the address, so a filtered view can be shared and survives a reload),
 * one section per track with its progress and first four labs, and the tracks still to come. The
 * address changes with `history.replaceState`, which Next's `useSearchParams` follows without
 * asking the server again: the server already sent every lab.
 */
export function CatalogueBrowser({ catalogue }: { catalogue: Schemas["LabCatalogue"] }) {
  const t = useTranslations("labsCatalogue");
  const pathname = usePathname();
  const params = useSearchParams();
  const trackIds = catalogue.tracks.map((section) => section.track);
  const address = readFilters(params, trackIds);

  // The search box answers each key at once; the address follows when typing pauses. When the
  // address changes by itself (Back, Forward), the box takes its value.
  const [query, setQuery] = useState(address.q);
  const [addressQuery, setAddressQuery] = useState(address.q);
  if (address.q !== addressQuery) {
    setAddressQuery(address.q);
    if (address.q !== query.trim()) setQuery(address.q);
  }
  const filters: Filters = { ...address, q: query };

  // `null`, not `history.state`: Next adds its own state, and a call that already carries that
  // state is taken for Next's own, so `useSearchParams` would not follow it.
  const addressOf = (search: string) => (search ? `${pathname}?${search}` : pathname);
  const write = (next: Filters) =>
    window.history.replaceState(null, "", addressOf(filterQuery(next)));
  const search = filterQuery(filters);
  const typed = addressOf(search);
  useEffect(() => {
    if (query.trim() === address.q) return;
    const timer = setTimeout(() => window.history.replaceState(null, "", typed), TYPING_MS);
    return () => clearTimeout(timer);
  }, [query, address.q, typed]);

  const [open, setOpen] = useState<Track[]>([]);
  const sections = catalogue.tracks
    .filter((section) => !filters.track || section.track === filters.track)
    .map((section) => ({ ...section, shown: section.labs.filter((lab) => matches(lab, filters)) }))
    .filter((section) => section.shown.length > 0);
  const filtered = narrows(filters) || filters.track !== null;
  const clear = () => {
    setQuery("");
    write(NO_FILTERS);
  };

  // A filter or "Hammasi": cards that stay slide to their new places, new ones fade in.
  const results = useRef<HTMLDivElement>(null);
  const visible = sections.flatMap((section) =>
    expanded(section.track) ? section.shown : section.shown.slice(0, FIRST),
  );
  useFlip(results, [visible.map((lab) => lab.templateId).join(" ")]);

  function expanded(track: Track) {
    return filters.track === track || open.includes(track);
  }

  const { active } = catalogue;
  const activeTrack = active
    ? (catalogue.tracks.find((section) =>
        section.labs.some((lab) => lab.templateId === active.templateId),
      )?.track ?? null)
    : null;

  return (
    <div className="max-w-page mx-auto box-content flex flex-col gap-8 px-6 pt-6 pb-[72px]">
      {active ? (
        <ActiveLab session={active} track={activeTrack ? t(`tracks.${activeTrack}.name`) : null} />
      ) : null}

      <section aria-label={t("filters.label")} className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            label={t("filters.search")}
            placeholder={t("filters.searchPlaceholder")}
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            wrapperClassName="min-w-0 flex-[1_1_280px]"
          />
          <SegmentedControl
            variant="brand"
            aria-label={t("filters.difficulty")}
            value={filters.difficulty ?? ALL}
            onValueChange={(value) =>
              write({ ...filters, difficulty: DIFFICULTIES.find((d) => d === value) ?? null })
            }
          >
            <SegmentedControlItem value={ALL}>{t("filters.all")}</SegmentedControlItem>
            {DIFFICULTIES.map((difficulty) => (
              <SegmentedControlItem key={difficulty} value={difficulty}>
                {t(`difficulty.${difficulty}`)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("filters.statusValue", {
                value: filters.status ? t(`status.${filters.status}`) : t("filters.all"),
              })}
            >
              {t("filters.statusValue", {
                value: filters.status ? t(`status.${filters.status}`) : t("filters.all"),
              })}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup
                value={filters.status ?? ALL}
                onValueChange={(value) =>
                  write({ ...filters, status: STATUSES.find((s) => s === value) ?? null })
                }
              >
                <DropdownMenuRadioItem value={ALL}>{t("filters.all")}</DropdownMenuRadioItem>
                {STATUSES.map((status) => (
                  <DropdownMenuRadioItem key={status} value={status}>
                    {t(`status.${status}`)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {trackIds.length > 1 ? (
          <SegmentedControl
            variant="track"
            aria-label={t("filters.tracks")}
            value={filters.track ?? ALL}
            onValueChange={(value) =>
              write({ ...filters, track: trackIds.find((id) => id === value) ?? null })
            }
          >
            <SegmentedControlItem value={ALL}>{t("filters.allTracks")}</SegmentedControlItem>
            {trackIds.map((track) => (
              <SegmentedControlItem key={track} value={track}>
                {t(`tracks.${track}.name`)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        ) : null}
      </section>

      <div ref={results} className="flex flex-col gap-8">
        {sections.length === 0 ? (
          <EmptyResults title={t("empty")} action={<EmptyResetButton onClick={clear} />} />
        ) : null}
        {sections.map((section) => (
          <TrackSection
            key={section.track}
            section={section}
            labs={section.shown}
            expanded={expanded(section.track)}
            canCollapse={filters.track !== section.track}
            onToggle={() =>
              setOpen((was) =>
                was.includes(section.track)
                  ? was.filter((track) => track !== section.track)
                  : [...was, section.track],
              )
            }
          />
        ))}
      </div>

      {!filtered && catalogue.upcoming.length > 0 ? <Soon tracks={catalogue.upcoming} /> : null}
    </div>
  );
}

/**
 * A track: its icon tile in the track's colour, its name and progress, "Kurs sifatida o'tish ›"
 * when a course teaches it and "Hammasi (N)" on the right, then its cards.
 */
function TrackSection({
  section,
  labs,
  expanded,
  canCollapse,
  onToggle,
}: {
  section: Schemas["CatalogueTrack"];
  labs: CatalogueLab[];
  expanded: boolean;
  canCollapse: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations("labsCatalogue");
  const name = t(`tracks.${section.track}.name`);
  const style = TRACK_STYLE[section.track];
  const titleId = `track-${section.track}`;
  const listId = `track-${section.track}-labs`;
  const shown = expanded ? labs : labs.slice(0, FIRST);
  const hidden = labs.length - shown.length;
  const toggle = hidden > 0 ? t("track.all", { n: labs.length }) : t("track.less");
  const canToggle = hidden > 0 || (expanded && canCollapse && labs.length > FIRST);
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div className="flex min-w-0 items-center gap-3.5">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl",
              style.tile,
              style.text,
            )}
          >
            <PracticeIcon size={20} />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id={titleId} className="font-heading text-22 text-fg m-0 font-bold break-words">
              {name}
            </h2>
            <div className="text-13 text-muted flex items-center gap-2.5">
              <ProgressBar
                value={section.total ? (section.passed / section.total) * 100 : 0}
                fillClassName={style.fill}
                label={t("track.progressLabel", { track: name })}
                className="w-[120px] shrink-0"
              />
              <span className="tabular-nums">
                {t("track.progress", { passed: section.passed, total: section.total })}
              </span>
            </div>
          </div>
        </div>
        {section.course || canToggle ? (
          <div className="flex flex-wrap items-center gap-4">
            {section.course ? (
              <Link
                href={`${routes.courses}/${section.course.slug}`}
                className="touch-target text-14 text-accent-hover hover:text-accent-pale"
              >
                {t("track.course")}
                <span className="sr-only">
                  : <span lang={contentLang(section.course)}>{section.course.title}</span>
                </span>{" "}
                <span aria-hidden="true">›</span>
              </Link>
            ) : null}
            {canToggle ? (
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={listId}
                aria-label={t("track.toggleOf", { action: toggle, track: name })}
                onClick={onToggle}
                className="press touch-target border-line-stronger text-13 text-fg hover:border-accent rounded-pill min-h-[38px] border bg-transparent px-4 font-medium"
              >
                {toggle}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <ul
        id={listId}
        className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(270px,100%),1fr))] gap-3.5 p-0"
      >
        {shown.map((lab) => (
          <li key={lab.templateId} data-flip={lab.templateId} className="flex min-w-0">
            <LabCard lab={lab} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "Tez orada": the tracks that have no published lab yet, and how many of theirs are coming. */
function Soon({ tracks }: { tracks: Schemas["UpcomingTrack"][] }) {
  const t = useTranslations("labsCatalogue");
  // The board says these tracks wait for Linux machines; say it only when that is why.
  const machines = tracks.every(({ track }) => MACHINE_TRACKS.includes(track));
  return (
    <Reveal asChild>
      <section aria-labelledby="soon-title" className="flex flex-col gap-3.5">
        <h2 id="soon-title" className="font-heading text-22 text-fg m-0 font-bold">
          {t("soon.title")}
        </h2>
        <p className="text-14 text-muted m-0">{machines ? t("soon.machines") : t("soon.text")}</p>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 p-0">
          {tracks.map(({ track, preparing }) => (
            <li
              key={track}
              className="border-line-strong rounded-card bg-sunken flex flex-col gap-2 border border-dashed px-[18px] py-4 opacity-80"
            >
              <span className="text-12 tracking-6 text-subtle flex items-center gap-2 font-semibold">
                <LockIcon />
                {t("soon.badge")}
              </span>
              <h3 className={cn("font-heading text-17 m-0 font-bold", TRACK_STYLE[track].text)}>
                {t(`tracks.${track}.name`)}
              </h3>
              <p className="text-13 text-subtle m-0">
                {preparing > 0 ? t("soon.preparing", { n: preparing }) : t("soon.planned")}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </Reveal>
  );
}
