"use client";

import { Avatar, Badge, Button, cn, Input } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { deleteChatMessage, pinChatMessage } from "@/lib/actions/live";
import { initials } from "@/lib/classroom";
import { isMuted, type ChatState, type Line } from "@/lib/chat";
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
      <div role="tablist" aria-label={t("title")} className="border-line flex gap-1 border-b p-3">
        {(["chat", "questions"] as const).map((item) => (
          <button
            key={item}
            role="tab"
            type="button"
            aria-selected={tab === item}
            onClick={() => setTab(item)}
            className={cn(
              "text-14 rounded-pill touch-target px-4 py-1.5 font-medium",
              tab === item ? "bg-fg text-base" : "text-body hover:text-fg",
            )}
          >
            {item === "chat" ? t("tabChat") : t("tabQuestions", { n: chat.questions.length })}
          </button>
        ))}
      </div>
      {chat.pinned ? (
        <div className="bg-accent-soft text-13 text-body flex flex-col gap-0.5 px-4 py-3">
          <span className="text-12 text-accent-hover font-medium">📌 {t("pinned")}</span>
          <span>{chat.pinned.text}</span>
        </div>
      ) : null}
      <div
        ref={list}
        role="tabpanel"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
      >
        {tab === "chat" ? (
          chat.lines.length === 0 ? (
            <p className="text-13 text-subtle m-0">{t("empty")}</p>
          ) : (
            chat.lines.map((line) => (
              <Message key={line.id} line={line} lessonId={lessonId} moderate={chat.canModerate} />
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
                <span className="text-14 text-fg break-words">{question.text}</span>
                <span className="text-12 text-subtle flex flex-wrap items-center gap-2">
                  {question.author.name}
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
      </div>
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
          {teacher ? `${line.author.name} · ${t("teacher")}` : line.author.name}
        </b>{" "}
        {line.text}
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
