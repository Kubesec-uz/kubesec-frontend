import type { Schemas } from "@kubesec/api-client";
import { Badge, Card } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CATEGORIES, DIFFICULTY_TONE } from "@/lib/ctf";
import { useFormat } from "@/lib/format";
import { routes } from "@/lib/routes";

type Challenge = Schemas["ChallengeCard"];

/**
 * The event's challenges by category. Each card opens the challenge's page; its value is what it
 * is worth on the board now (a dynamic challenge falls as it is solved).
 */
export function ChallengeBoard({ slug, challenges }: { slug: string; challenges: Challenge[] }) {
  const t = useTranslations("ctfEvent");
  const f = useFormat();
  const groups = CATEGORIES.map((category) => ({
    category,
    items: challenges.filter((challenge) => challenge.category === category),
  })).filter((group) => group.items.length > 0);

  return (
    <div className="flex flex-col gap-7">
      {groups.map(({ category, items }) => (
        <section
          key={category}
          aria-labelledby={`ctf-category-${category}`}
          className="flex flex-col gap-3.5"
        >
          <h3
            id={`ctf-category-${category}`}
            className="text-12 tracking-8 text-subtle m-0 font-semibold uppercase"
          >
            {t(`categories.${category}`)}
          </h3>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-3.5 p-0">
            {items.map((challenge) => (
              <li key={challenge.id} className="flex">
                <Card
                  tone={challenge.solvedByMe ? "success" : "surface"}
                  radius="lg"
                  lift
                  asChild
                  className="flex min-w-0 flex-1 flex-col gap-3 p-4"
                >
                  <Link
                    href={routes.ctfChallenge(slug, challenge.id)}
                    data-challenge={challenge.id}
                    data-solved={challenge.solvedByMe || undefined}
                  >
                    <span className="flex items-start justify-between gap-2.5">
                      <span className="text-16 text-fg min-w-0 font-semibold [overflow-wrap:anywhere]">
                        {challenge.title}
                      </span>
                      <span className="text-15 text-green-light shrink-0 font-mono font-semibold">
                        {t("points", { n: challenge.value })}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={DIFFICULTY_TONE[challenge.difficulty]} variant="soft" size="sm">
                        {t(`difficulty.${challenge.difficulty}`)}
                      </Badge>
                      {challenge.kind === "instance" ? (
                        <Badge tone="blue" variant="outline" size="sm">
                          {t("kind.instance")}
                        </Badge>
                      ) : null}
                      {challenge.solvedByMe ? (
                        <Badge tone="green" variant="solid" size="sm">
                          {t("solved")}
                        </Badge>
                      ) : null}
                    </span>
                    <span className="text-13 text-muted mt-auto">
                      {t("solves", { n: challenge.solves, count: f.number(challenge.solves) })}
                    </span>
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
