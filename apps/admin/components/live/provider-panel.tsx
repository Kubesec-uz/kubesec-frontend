"use client";

import type { Schemas } from "@kubesec/api-client";
import { Badge, Button } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { asContent } from "@/components/content";
import { Panel } from "@/components/panel";
import { connectYoutube, disconnectYoutube } from "@/lib/actions/live";
import { formatsFor } from "@/lib/format";

/**
 * The provider panel (D-76): the YouTube channel (connect with Google, disconnect) and the
 * BigBlueButton status. A provider that this installation does not have is not shown.
 */
export function ProviderPanel({
  providers,
  channel,
}: {
  providers: Schemas["LiveProviderOption"][];
  channel: Schemas["YoutubeChannel"] | null;
}) {
  const t = useTranslations("live.providers");
  const available = (kind: Schemas["LiveProviderKind"]) =>
    providers.some(({ provider, available: on }) => provider === kind && on);
  const youtube = available("youtube") && channel?.configured !== false;
  const bbb = available("bbb");
  return (
    <Panel id="providers" title={t("title")} className="box-content min-w-0 flex-[1_1_320px]">
      {youtube && channel ? <Youtube channel={channel} /> : null}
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

function Youtube({ channel }: { channel: Schemas["YoutubeChannel"] }) {
  const t = useTranslations("live.providers");
  const f = formatsFor(useLocale());
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <section aria-labelledby="youtube-status" className="flex flex-col gap-2">
      <h3 id="youtube-status" className="text-15 text-fg m-0 font-semibold">
        YouTube
      </h3>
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
            run={disconnectYoutube}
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
