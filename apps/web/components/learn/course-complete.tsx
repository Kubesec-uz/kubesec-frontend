"use client";

import type { Schemas } from "@kubesec/api-client";
import {
  Badge,
  Button,
  CertificateCard,
  Confetti,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  Skeleton,
  useBecameTrue,
} from "@kubesec/ui";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { inLang } from "@/components/content";
import { courseCertificate } from "@/lib/actions/learning";
import { contentLang } from "@/lib/content-lang";
import { useEventually } from "@/lib/eventually";
import { useFormat } from "@/lib/format";
import { routes } from "@/lib/routes";
import { NEXT_LESSON_ID } from "./ids";

/** Remembers a celebrated course, so it is celebrated once even if new lessons come later. */
const seenKey = (slug: string) => `ks-course-done:${slug}`;

/**
 * The course was finished on this screen (its last lesson just counted): a one-time celebration,
 * then the certificate card rises in once the API has issued it (shortly after). Until then its
 * place holds a skeleton of the card; a course whose certificate waits for the exam says so and
 * leads there. Reduced motion: no confetti, the badge and the card simply appear.
 */
export function CourseComplete({
  course,
  done,
  examHref,
}: {
  course: Pick<Schemas["LearnCourse"], "slug" | "title">;
  /** The course progress is 100 %. */
  done: boolean;
  /** The course's exam, when it has one. */
  examHref: string | null;
}) {
  const t = useTranslations("courseDone");
  const tc = useTranslations("certificates");
  const tCommon = useTranslations("common");
  const f = useFormat();
  const finished = useBecameTrue(done);
  // Celebrated before (the course got new lessons since)? Read once; the server says no.
  const [celebrated] = useState(
    () => typeof window !== "undefined" && localStorage.getItem(seenKey(course.slug)) !== null,
  );
  const [closed, setClosed] = useState(false);
  const open = finished && !celebrated && !closed;
  useEffect(() => {
    if (finished) localStorage.setItem(seenKey(course.slug), "1");
  }, [finished, course.slug]);
  const certificate = useEventually(open, () => courseCertificate(course.slug));

  return (
    <Dialog open={open} onOpenChange={(next) => setClosed(!next)}>
      <DialogContent
        className="items-center text-center"
        // It opened by itself, with no trigger to go back to: the learner goes on to the next lesson.
        onCloseAutoFocus={(event) => {
          const next = document.getElementById(NEXT_LESSON_ID);
          if (!next) return;
          event.preventDefault();
          next.focus();
        }}
      >
        {/* Over the whole dialog, from the badge. */}
        <Confetti className="[--ks-burst-y:56px] max-md:[--ks-burst-y:44px]" />
        <div className="flex w-full flex-col items-center gap-3 pt-2">
          <Badge variant="soft" tone="green" size="md" className="motion-pop">
            {t("badge")}
          </Badge>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t.rich("text", { course: course.title, content: inLang(contentLang(course)) })}
          </DialogDescription>
        </div>
        {certificate === undefined ? (
          <Skeleton className="h-[150px] w-full rounded-lg" />
        ) : certificate ? (
          // After the burst has begun: the card is what stays.
          <div
            className="motion-up w-full text-left"
            style={{ "--ks-delay": "300ms" } as CSSProperties}
          >
            <CertificateCard
              compact
              title={<span lang={contentLang(certificate)}>{certificate.courseTitle}</span>}
              meta={tc("meta", { id: certificate.code, date: f.date(certificate.issuedAt) })}
              verifiedLabel={tc("verified")}
              actions={
                <Link
                  href={routes.certificates}
                  className="touch-target text-accent hover:text-accent-hover"
                >
                  {tc("title")}
                </Link>
              }
            />
          </div>
        ) : examHref ? (
          <p className="text-14 text-muted m-0">{t("examNext")}</p>
        ) : null}
        <DialogFooter className="w-full">
          {certificate === null && examHref ? (
            <Button asChild>
              <Link href={examHref}>{t("exam")}</Link>
            </Button>
          ) : null}
          <DialogClose asChild>
            <Button variant="outline">{tCommon("close")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
