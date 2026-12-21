"use client";

import {
  Avatar,
  Badge,
  Button,
  cn,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { deleteChatMessage, pinChatMessage } from "@/lib/actions/live";
import { initials } from "@/lib/classroom";
import { isMuted, type ChatState, type Line } from "@/lib/chat";
import { CONTENT_LANG } from "@/lib/content-lang";
import { loginHref, routes } from "@/lib/routes";

type Tab = "chat" | "questions";

/** Chat and questions of a lesson (LiveLesson board): pinned message, votes, "Kutilmoqda". */
export function ChatPanel({
  lessonId,
  chat,
  signedIn,
  post,
  vote,
  dismissError,
}: {
  lessonId: string;
  chat: ChatState;
  signedIn: boolean;
  post: (type: "send" | "ask", text: string) => boolean;
  vote: (questionId: string) => boolean;
  dismissError: () => void;
}) {
  const t = useTranslations("live.chat");
  const [tab, setTab] = useState<Tab>("chat");
  const [text, setText] = useState("");
  const [asked, setAsked] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!chat.mutedUntil) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [chat.mutedUntil]);
  const muted = isMuted(chat, now);
  const canType = signedIn && chat.canPost && !muted && chat.connection === "open";

  // New messages scroll into view, unless the reader scrolled up to read.
  useEffect(() => {
    const el = list.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 120)
      el.scrollTop = el.scrollHeight;
  }, [chat.lines.length, tab]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || !canType) return;
    if (post(tab === "chat" ? "send" : "ask", value)) {
      setText("");
      setAsked(tab === "questions");
    }
  };

  const hint = !signedIn
    ? null
    : muted
      ? t("muted")
      : chat.connection !== "open"
        ? t("offline")
        : tab === "questions"
          ? t("questionHint")
          : null;

  return (
    <section
      aria-label={t("title")}
      className="rounded-card border-line-strong bg-surface flex max-h-[calc(100vh-120px)] min-h-[420px] flex-col overflow-hidden border"
    >
      <Tabs
        variant="pill"
        value={tab}
        onValueChange={(value) => setTab(value === "questions" ? "questions" : "chat")}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="border-line border-b p-3">
          <TabsList aria-label={t("title")}>
            <TabsTrigger value="chat">{t("tabChat")}</TabsTrigger>
            <TabsTrigger value="questions">
              {t("tabQuestions", { n: chat.questions.length })}
            </TabsTrigger>
          </TabsList>
        </div>
        {chat.pinned ? (
          <div className="bg-accent-soft text-13 text-body flex flex-col gap-0.5 px-4 py-3">
            <span className="text-12 text-accent-hover font-medium">📌 {t("pinned")}</span>
            <span lang={CONTENT_LANG}>{chat.pinned.text}</span>
          </div>
        ) : null}
        <TabsContent
          ref={list}
          value={tab}
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
        >
          {tab === "chat" ? (
            chat.lines.length === 0 ? (
              <p className="text-13 text-subtle m-0">{t("empty")}</p>
            ) : (
              chat.lines.map((line) => (
                <Message
                  key={line.id}
                  line={line}
                  lessonId={lessonId}
                  moderate={chat.canModerate}
                />
              ))
            )
          ) : chat.questions.length === 0 ? (
            <p className="text-13 text-subtle m-0">{t("noQuestions")}</p>
          ) : (
            chat.questions.map((question) => (
              <div
                key={question.id}
                className="border-line-strong bg-card flex gap-3 rounded-md border p-3"
              >
                <button
                  type="button"
                  aria-pressed={question.voted}
                  aria-label={t("vote", { n: question.votes })}
                  disabled={!canType}
                  onClick={() => vote(question.id)}
                  className={cn(
                    "touch-target text-12 flex size-11 shrink-0 flex-col items-center justify-center rounded-md border",
                    question.voted ? "border-accent text-accent" : "border-line-strong text-body",
                  )}
                >
                  <span aria-hidden="true">▲</span>
                  <span>{question.votes}</span>
                </button>
                <div className="flex min-w-0 flex-col gap-1">
                  <span lang={CONTENT_LANG} className="text-14 text-fg break-words">
                    {question.text}
                  </span>
                  <span className="text-12 text-subtle flex flex-wrap items-center gap-2">
                    <span lang={CONTENT_LANG}>{question.author.name}</span>
                    {question.status === "pending" ? (
                      <Badge tone="warning" variant="soft" size="sm">
                        {t("pending")}
                      </Badge>
                    ) : null}
                    {question.status === "answered" ? (
                      <Badge tone="green" variant="soft" size="sm">
                        {t("answered")}
                      </Badge>
                    ) : null}
                  </span>
                </div>
              </div>
            ))
          )}
        </TabsContent>
      </Tabs>
      <div className="border-line flex flex-col gap-2 border-t p-3">
        {chat.error ? (
          <p
            role="alert"
            className="text-13 text-warning m-0 flex items-center justify-between gap-2"
          >
            <span>
              {t(`error.${chat.error.code}`, {
                n: Math.max(1, Math.ceil((chat.error.retryAfterMs ?? 1000) / 1000)),
              })}
            </span>
            <button type="button" onClick={dismissError} className="text-12 underline">
              {t("dismiss")}
            </button>
          </p>
        ) : null}
        {asked && tab === "questions" && !chat.error ? (
          <p role="status" className="text-13 text-green-light m-0">
            {t("asked")}
          </p>
        ) : null}
        {signedIn ? (
          <form onSubmit={submit} className="flex items-center gap-2">
            <Input
              aria-label={tab === "chat" ? t("messageLabel") : t("questionLabel")}
              placeholder={tab === "chat" ? t("messagePlaceholder") : t("questionPlaceholder")}
              value={text}
              maxLength={tab === "chat" ? 500 : 300}
              disabled={!canType}
              onChange={(event) => setText(event.target.value)}
              className="min-w-0 flex-1"
            />
            <Button
              type="submit"
              size="compact"
              disabled={!canType || !text.trim()}
              aria-label={tab === "chat" ? t("send") : t("ask")}
            >
              {tab === "chat" ? "↑" : t("ask")}
            </Button>
          </form>
        ) : (
          <p className="text-13 text-muted m-0">
            {t("signInToWrite")}{" "}
            <Link
              href={loginHref(routes.liveLesson(lessonId))}
              className="text-accent-hover underline"
            >
              {t("signIn")}
            </Link>
          </p>
        )}
        {hint ? <p className="text-12 text-subtle m-0">{hint}</p> : null}
      </div>
    </section>
  );
}

function Message({
  line,
  lessonId,
  moderate,
}: {
  line: Line;
  lessonId: string;
  moderate: boolean;
}) {
  const t = useTranslations("live.chat");
  const teacher = line.author.role !== "viewer";
  return (
    <div className={cn("group flex gap-2.5", line.pending && "opacity-60")}>
      <Avatar initials={initials(line.author.name)} size={26} />
      <div className="text-14 text-body min-w-0 flex-1 break-words">
        <b className={cn(teacher ? "text-accent-hover" : "text-fg")}>
          <span lang={CONTENT_LANG}>{line.author.name}</span>
          {teacher ? ` · ${t("teacher")}` : null}
        </b>{" "}
        <span lang={CONTENT_LANG}>{line.text}</span>
      </div>
      {moderate && !line.pending ? (
        <span className="flex shrink-0 gap-1">
          <button
            type="button"
            className="text-12 text-subtle hover:text-fg touch-target"
            onClick={() => void pinChatMessage(lessonId, line.id)}
          >
            {t("pin")}
          </button>
          <button
            type="button"
            className="text-12 text-subtle hover:text-danger touch-target"
            onClick={() => void deleteChatMessage(lessonId, line.id)}
          >
            {t("delete")}
          </button>
        </span>
      ) : null}
    </div>
  );
}
