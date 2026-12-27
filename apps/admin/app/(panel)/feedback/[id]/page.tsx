import { AdminPageHeader, Badge } from "@kubesec/ui";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { Facts } from "@/components/facts";
import { FeedbackActions } from "@/components/feedback/feedback-actions";
import { Panel } from "@/components/panel";
import { load } from "@/lib/api";
import { formatsFor } from "@/lib/format";
import { routes } from "@/lib/navigation";
import { uuidParam } from "@/lib/params";
import { feedbackTone } from "@/lib/tones";
import { webUrl } from "@/lib/web";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("feedback");
  return { title: t("one") };
}

const link = "text-accent hover:text-accent-hover";

/** /feedback/[id] — not designed: one message, its sender and its screenshot. */
export default async function FeedbackMessagePage({ params }: Props) {
  const id = uuidParam((await params).id);
  const [message, t, locale] = await Promise.all([
    load((api) => api.GET("/api/v1/admin/feedback/{id}", { params: { path: { id } } })),
    getTranslations("feedback"),
    getLocale(),
  ]);
  const f = formatsFor(locale);
  const { user, screenshot } = message;
  // An address with a code left out of it (`/uz/join/…`) leads nowhere.
  const address = message.page.includes("…") ? null : webUrl(message.page);

  return (
    <>
      <AdminPageHeader
        title={t("one")}
        subtitle={t("breadcrumb")}
        actions={<Badge tone={feedbackTone[message.status]}>{t(`status.${message.status}`)}</Badge>}
      />
      <Panel id="message" title={t("message")}>
        {/* Written by anybody: always text, never markup. */}
        <p
          className="text-15 text-body-alt m-0 leading-[1.6] [overflow-wrap:anywhere] whitespace-pre-wrap"
          data-testid="feedback-text"
        >
          {message.text}
        </p>
        <FeedbackActions id={message.id} status={message.status} />
      </Panel>
      <Panel id="details" title={t("details")}>
        <Facts
          rows={[
            {
              label: t("columns.page"),
              value: address ? (
                <a
                  href={address}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${link} font-mono`}
                >
                  {message.page}
                </a>
              ) : (
                <span className="font-mono">{message.page}</span>
              ),
            },
            {
              label: t("columns.sender"),
              value: user ? (
                <Link href={routes.user(user.id)} className={link}>
                  {user.displayName}
                </Link>
              ) : (
                t("visitor")
              ),
            },
            ...(user ? [{ label: t("email"), value: user.email }] : []),
            { label: t("columns.sent"), value: f.dateTime(message.createdAt) },
            ...(message.doneAt ? [{ label: t("done"), value: f.dateTime(message.doneAt) }] : []),
          ]}
        />
      </Panel>
      {screenshot ? (
        <Panel id="screenshot" title={t("screenshot")}>
          {screenshot.available ? (
            <a
              href={routes.feedbackScreenshot(message.id)}
              target="_blank"
              rel="noopener noreferrer"
              title={t("openImage")}
              className="self-start"
            >
              {/* Private: this app's own handler passes it on, and no image optimizer keeps it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={routes.feedbackScreenshot(message.id)}
                alt={t("screenshotAlt")}
                width={screenshot.width}
                height={screenshot.height}
                className="border-line-strong h-auto max-w-full rounded-lg border"
              />
            </a>
          ) : (
            <p className="text-14 text-warning m-0">{t("screenshotMissing")}</p>
          )}
        </Panel>
      ) : null}
    </>
  );
}
