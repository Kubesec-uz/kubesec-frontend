"use client";

import type { Schemas } from "@kubesec/api-client";
import { Button, Field, Select } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ActionForm } from "@/components/forms/action-form";
import { Panel } from "@/components/panel";
import { saveLiveSettings } from "@/lib/actions/live";

type After = Schemas["VideoAfterLesson"];

/** The platform's setting: what YouTube videos become after lessons without their own choice. */
export function VideoSettings({ current }: { current: After }) {
  const t = useTranslations("live.videoSettings");
  const tv = useTranslations("liveVideo");
  const [value, setValue] = useState(current);
  return (
    <Panel id="video-settings" title={t("title")}>
      <p className="text-13 text-muted m-0">{t("text")}</p>
      <ActionForm save={() => saveLiveSettings(value)}>
        {(pending) => (
          <>
            <Field label={tv("after")} hint={tv(`meaning.${value}`)}>
              <Select
                value={value}
                onChange={({ target }) =>
                  setValue(target.value === "unlisted" ? "unlisted" : "private")
                }
              >
                <option value="private">{tv("privacy.private")}</option>
                <option value="unlisted">{tv("privacy.unlisted")}</option>
              </Select>
            </Field>
            <Button type="submit" size="compact" className="self-start" loading={pending}>
              {tv("save")}
            </Button>
          </>
        )}
      </ActionForm>
    </Panel>
  );
}
