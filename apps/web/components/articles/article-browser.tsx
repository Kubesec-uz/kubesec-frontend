"use client";

import type { Schemas } from "@kubesec/api-client";
import { SearchInput, SegmentedControl, SegmentedControlItem, useFlip } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRef, useState, type ReactNode } from "react";
import { inLang } from "@/components/content";
import { EmptyResetButton, EmptyResults } from "@/components/empty-results";
import { contentLang } from "@/lib/content-lang";
import { routes } from "@/lib/routes";

const ALL = "all";
const TAGS: Schemas["ArticleTag"][] = ["kubernetes", "security", "devops"];

type Card = Schemas["ArticleCard"] & {
  /** Publication day, formatted. */
  date: string;
};

/** Articles.dc.html below the header: search, tag chips, featured article, card grid. */
export function ArticleBrowser({
  heading,
  featured,
  cards: all,
}: {
  heading: ReactNode;
  featured?: Card & { readMinutes?: number };
  cards: Card[];
}) {
  const t = useTranslations("articles");
  const [tag, setTag] = useState<string>(ALL);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLocaleLowerCase("uz");
  const cards = all.filter(
    (card) =>
      (tag === ALL || card.tag === tag) &&
      (!needle || `${card.title} ${card.excerpt}`.toLocaleLowerCase("uz").includes(needle)),
  );
  // A filter change: the cards that stay slide to their new places, new ones fade in.
  const list = useRef<HTMLUListElement>(null);
  useFlip(list, [cards.map((card) => card.slug).join(" ")]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        {heading}
        <SearchInput
          tone="card"
          size="lg"
          iconSize={18}
          label={t("searchLabel")}
          placeholder={t("searchPlaceholder")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          wrapperClassName="min-w-[254px] flex-[0_1_394px] gap-2.5 px-4"
        />
      </div>

      <SegmentedControl
        variant="chip"
        value={tag}
        onValueChange={setTag}
        aria-label={t("tagsLabel")}
      >
        <SegmentedControlItem value={ALL}>{t("all")}</SegmentedControlItem>
        {TAGS.map((item) => (
          <SegmentedControlItem key={item} value={item}>
            #{item}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>

      {featured ? <FeaturedArticle article={featured} /> : null}

      {cards.length > 0 ? (
        <ul
          ref={list}
          className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-5 p-0"
        >
          {cards.map((card) => (
            <li key={card.slug} data-flip={card.slug} className="flex">
              <Link
                href={`${routes.articles}/${card.slug}`}
                className="rounded-card border-line bg-card text-body-alt hover:border-line-strong hover:text-body-alt flex flex-1 flex-col gap-3 border p-6"
              >
                <span className="text-12 text-accent font-mono font-medium">#{card.tag}</span>
                <h3
                  lang={contentLang(card)}
                  className="font-heading text-20 text-fg m-0 leading-[1.3] font-semibold"
                >
                  {card.title}
                </h3>
                <p lang={contentLang(card)} className="text-15 text-subtle m-0 leading-[1.6]">
                  {card.excerpt}
                </p>
                <span className="text-13 text-subtle mt-auto pt-2">
                  {t.rich("cardMeta", {
                    author: card.authorName,
                    date: card.date,
                    content: inLang(),
                  })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyResults
          action={
            <EmptyResetButton
              onClick={() => {
                setTag(ALL);
                setQuery("");
              }}
            />
          }
        />
      )}
    </>
  );
}

function FeaturedArticle({ article }: { article: Card & { readMinutes?: number } }) {
  const t = useTranslations("articles");
  return (
    <Link
      href={`${routes.articles}/${article.slug}`}
      className="rounded-card-large border-line-accent bg-accent-soft text-body-alt hover:text-body-alt flex flex-wrap gap-8 border p-9"
    >
      <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-3.5">
        <span className="text-13 text-accent font-mono font-medium">
          {t("featured", { tag: `#${article.tag}` })}
        </span>
        <h2
          lang={contentLang(article)}
          className="font-heading text-32 text-fg m-0 leading-[1.2] font-bold"
        >
          {article.title}
        </h2>
        <p lang={contentLang(article)} className="text-16 text-subtle m-0 leading-[1.6]">
          {article.excerpt}
        </p>
        <span className="text-14 text-subtle">
          {t.rich("featuredMeta", {
            author: article.authorName,
            date: article.date,
            minutes: article.readMinutes ?? "—",
            content: inLang(),
          })}
        </span>
      </div>
      <pre
        aria-hidden="true"
        className="border-line bg-code text-13 text-subtle m-0 box-content min-w-0 flex-[1_1_320px] rounded-lg border p-5 font-mono leading-[1.8] whitespace-pre-wrap"
      >
        <span className="text-accent">$</span>
        {" kubectl get pods -A -o json | \\\n"}
        {"  jq '.items[] | select(.spec.containers[]\n"}
        {"  .securityContext.privileged==true)\n"}
        {"  | .metadata.name'\n"}
        <span className="text-warning">{'"debug-tools"'}</span>
        {"\n"}
        <span className="text-warning">{'"legacy-agent"'}</span>
      </pre>
    </Link>
  );
}
