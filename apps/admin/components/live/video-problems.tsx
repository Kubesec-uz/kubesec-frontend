import type { Schemas } from "@kubesec/api-client";
import { Badge } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { SOURCE_LANG } from "@/components/content";
import { ActionButton } from "@/components/forms/action-button";
import { Panel } from "@/components/panel";
import { retryLiveVideo } from "@/lib/actions/live";
import { formatsFor } from "@/lib/format";

/** Videos whose privacy YouTube has not changed (yet): why, and a new try. Nothing when all is well. */
export function VideoProblems({ problems }: { problems: Schemas["LiveVideoProblem"][] }) {
  const t = useTranslations("live.videoProblems");
  const tv = useTranslations("liveVideo");
  const f = formatsFor(useLocale());
  if (problems.length === 0) return null;
  return (
    <Panel id="video-problems" title={t("title")}>
      <p className="text-14 text-muted m-0">{t("text")}</p>
      <ul className="m-0 flex list-none flex-col p-0">
        {problems.map(({ lessonId, title, change }) => (
          <li
            key={`${lessonId} ${change.updatedAt}`}
            className="border-line flex flex-wrap items-start justify-between gap-3 border-t py-3"
          >
            <div className="flex min-w-0 flex-1 basis-72 flex-col gap-1">
              <span className="flex flex-wrap items-center gap-2.5">
                <Badge tone={change.state === "failed" ? "danger" : "warning"}>
                  {t(change.state === "failed" ? "gaveUp" : "trying")}
                </Badge>
                <span lang={title ? SOURCE_LANG : undefined} className="text-15 text-fg">
                  {title ?? t("unnamed")}
                </span>
              </span>
              <span className="text-13 text-body">
                {change.problem ? `${t(`problem.${change.problem}`)} ` : null}
                {change.nextAttemptAt
                  ? tv("change.retrying", { time: f.dateTime(change.nextAttemptAt) })
                  : null}
              </span>
              <span className="text-13 text-subtle">
                {t("wanted", { value: tv(`privacy.${change.target}`) })} ·{" "}
                {t("attempts", { n: change.attempts })}
              </span>
              {change.detail ? (
                <span lang="en" className="text-13 text-subtle font-mono wrap-anywhere">
                  {change.detail}
                </span>
              ) : null}
            </div>
            <ActionButton
              variant="outline"
              size="compact"
              run={retryLiveVideo.bind(null, lessonId)}
            >
              {t("retry")}
            </ActionButton>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
