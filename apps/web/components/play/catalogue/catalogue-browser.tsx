"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  Badge,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  ProgressBar,
  Reveal,
  SearchInput,
  SegmentedControl,
  SegmentedControlItem,
  useFlip,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EmptyResetButton, EmptyResults } from "@/components/empty-results";
import { routes } from "@/lib/routes";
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

/** Cards a track shows before "Hammasi (N)". */
const FIRST = 4;
/** The search goes into the address this long after the last key. */
const TYPING_MS = 300;
const ALL = "all";

/**
 * The catalogue below the strip: search, difficulty, status and track filters (all in the
 * address, so a filtered view can be shared and survives a reload), one section per track with
 * its progress and first four labs, and the tracks still to come. The address changes with
 * `history.replaceState`, which Next's `useSearchParams` follows without asking the server again:
 * the server already sent every lab.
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

  return (
    <div className="max-w-page mx-auto box-content flex flex-col gap-8 px-6 pt-7 pb-16">
      <section aria-label={t("filters.label")} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            label={t("filters.search")}
            placeholder={t("filters.searchPlaceholder")}
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            wrapperClassName="min-w-0 flex-[1_1_260px] max-w-[420px]"
          />
          <SegmentedControl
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
            variant="chip"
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

      <div ref={results} className="flex flex-col gap-10">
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
  const titleId = `track-${section.track}`;
  const listId = `track-${section.track}-labs`;
  const shown = expanded ? labs : labs.slice(0, FIRST);
  const hidden = labs.length - shown.length;
  const toggle = hidden > 0 ? t("track.all", { n: labs.length }) : t("track.less");
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1">
          <h2 id={titleId} className="font-heading text-24 text-fg m-0 font-bold">
            {name}
          </h2>
          <p className="text-14 text-muted m-0">{t(`tracks.${section.track}.text`)}</p>
        </div>
        {section.course ? (
          <Link
            href={`${routes.courses}/${section.course.slug}`}
            aria-label={`${t("track.course")}: ${section.course.title}`}
            className="touch-target text-14 text-accent hover:text-accent-hover inline-flex items-center gap-1.5 font-semibold"
          >
            {t("track.course")}
            <span aria-hidden="true">→</span>
          </Link>
        ) : null}
      </div>
      <div className="flex items-center gap-3">
        <ProgressBar
          value={section.total ? (section.passed / section.total) * 100 : 0}
          fill="success"
          size="sm"
          label={t("track.progressLabel", { track: name })}
          className="max-w-[320px]"
        />
        <span className="text-13 text-muted shrink-0 tabular-nums">
          {t("track.progress", { passed: section.passed, total: section.total })}
        </span>
      </div>
      <ul
        id={listId}
        className="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4"
      >
        {shown.map((lab) => (
          <li key={lab.templateId} data-flip={lab.templateId} className="flex min-w-0">
            <LabCard lab={lab} />
          </li>
        ))}
      </ul>
      {hidden > 0 || (expanded && canCollapse && labs.length > FIRST) ? (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-label={`${toggle}: ${name}`}
          onClick={onToggle}
          className="touch-target text-14 text-body hover:text-fg self-start font-semibold"
        >
          {toggle}
        </button>
      ) : null}
    </section>
  );
}

/** "Tez orada": the tracks that have no published lab yet. */
function Soon({ tracks }: { tracks: Track[] }) {
  const t = useTranslations("labsCatalogue");
  return (
    <Reveal asChild>
      <section aria-labelledby="soon-title" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="soon-title" className="font-heading text-24 text-fg m-0 font-bold">
            {t("soon.title")}
          </h2>
          <p className="text-14 text-muted m-0">{t("soon.text")}</p>
        </div>
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {tracks.map((track) => (
            <li
              key={track}
              className="border-line-strong rounded-card flex flex-col gap-2 border border-dashed px-5 py-4"
            >
              <Badge tone="muted" className="self-start">
                {t("soon.badge")}
              </Badge>
              <h3 className="text-16 text-fg m-0 font-bold">{t(`tracks.${track}.name`)}</h3>
              <p className="text-13 text-muted m-0">{t(`tracks.${track}.text`)}</p>
            </li>
          ))}
        </ul>
      </section>
    </Reveal>
  );
}
