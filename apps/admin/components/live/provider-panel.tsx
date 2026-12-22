"use client";

import type { Schemas } from "@kubesec/api-client";
import { Badge, Button } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { asContent } from "@/components/content";
import { Panel } from "@/components/panel";
import { connectYoutube, disconnectYoutube } from "@/lib/actions/live";
import { formatsFor } from "@/lib/format";
import type { YoutubeReturn } from "@/lib/live";

/**
 * The provider panel (D-76): the YouTube channel (connect with Google, disconnect) and the
 * BigBlueButton status. A provider that this installation does not have is not shown.
 * `returned`: how the last connection ended, when Google's round trip has just ended here.
 */
export function ProviderPanel({
  providers,
  channel,
  returned,
}: {
  providers: Schemas["LiveProviderOption"][];
  channel: Schemas["YoutubeChannel"] | null;
  returned: YoutubeReturn | null;
}) {
  const t = useTranslations("live.providers");
  const available = (kind: Schemas["LiveProviderKind"]) =>
    providers.some(({ provider, available: on }) => provider === kind && on);
  const youtube = available("youtube") && channel?.configured !== false;
  const bbb = available("bbb");
  return (
    <Panel id="providers" title={t("title")} className="box-content min-w-0 flex-[1_1_320px]">
      {youtube && channel ? <Youtube channel={channel} returned={returned} /> : null}
      {bbb ? (
        <section aria-labelledby="bbb-status" className="flex flex-col gap-1.5">
          <h3 id="bbb-status" className="text-15 text-fg m-0 font-semibold">
            BigBlueButton
          </h3>
          <Badge tone="green" className="self-start">
            {t("bbbReady")}
          </Badge>
          <p className="text-13 text-muted m-0">{t("bbbText")}</p>
        </section>
      ) : null}
      {!youtube && !bbb ? <p className="text-14 text-muted m-0">{t("none")}</p> : null}
    </Panel>
  );
}

function Youtube({
  channel,
  returned,
}: {
  channel: Schemas["YoutubeChannel"];
  returned: YoutubeReturn | null;
}) {
  const t = useTranslations("live.providers");
  const f = formatsFor(useLocale());
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState(returned);
  // The result is shown once: the address loses `?youtube=` so a reload or a refresh does not
  // repeat it.
  useEffect(() => {
    if (!returned) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("youtube");
    url.searchParams.delete("reason");
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }, [returned]);
  return (
    <section aria-labelledby="youtube-status" className="flex flex-col gap-2">
      <h3 id="youtube-status" className="text-15 text-fg m-0 font-semibold">
        YouTube
      </h3>
      {notice ? <YoutubeNotice returned={notice} /> : null}
      {channel.connected ? (
        <>
          <Badge tone="green" className="self-start">
            {t("connected")}
          </Badge>
          <p className="text-14 text-body m-0">
            {asContent(channel.channelTitle, channel)}
            {channel.connectedAt ? (
              <span className="text-13 text-subtle"> · {f.dateTime(channel.connectedAt)}</span>
            ) : null}
          </p>
          <ActionButton
            variant="danger-outline"
            size="compact"
            run={() => {
              setNotice(null);
              return disconnectYoutube();
            }}
            confirm={{
              title: t("disconnectTitle"),
              text: t("disconnectText"),
              action: t("disconnect"),
            }}
          >
            {t("disconnect")}
          </ActionButton>
        </>
      ) : (
        <>
          <Badge tone="warning" className="self-start">
            {t("notConnected")}
          </Badge>
          <p className="text-13 text-muted m-0">{t("youtubeText")}</p>
          <Button
            size="compact"
            loading={pending}
            className="self-start"
            onClick={() =>
              start(async () => {
                setNotice(null);
                const result = await connectYoutube();
                setFailed(!result.ok);
                if (result.ok) window.location.assign(result.data.authorizeUrl);
              })
            }
          >
            {t("connect")}
          </Button>
          {failed ? (
            <p role="alert" className="text-13 text-warning m-0">
              {t("failed")}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

/** How Google's round trip ended (D-219): a status when connected, an alert otherwise. */
function YoutubeNotice({ returned }: { returned: YoutubeReturn }) {
  const t = useTranslations("live.youtube");
  return returned === "connected" ? (
    <p role="status" className="text-13 text-green m-0">
      {t(returned)}
    </p>
  ) : (
    <p role="alert" className="text-13 text-warning m-0">
      {t(returned)}
    </p>
  );
}
