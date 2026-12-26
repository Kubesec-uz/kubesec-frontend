"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button, Field, Input, SaveStatus, Switch, Textarea } from "@kubesec/ui";
import { localeNames, locales, type Locale } from "@kubesec/i18n";
import { useLocale, useTranslations } from "next-intl";
import { useId, useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { Link } from "@/i18n/navigation";
import { saveTeacherProfile, uploadTeacherImage } from "@/lib/actions/teach";
import { localizedHref, routes } from "@/lib/routes";
import { BIO_MAX, mediaHref, TEACHER_SLUG } from "@/lib/teach";

type Profile = Schemas["OwnTeacherProfile"];
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const IMAGE_MAX_BYTES = 2 * 1024 * 1024;

/**
 * The form of a teacher's public page (backend D-259): its address, the opt-in switch, the
 * photo and the text in three languages (plain text). The photo has no description field: the
 * public page describes it with the teacher's name. Not designed: the settings page's fields.
 */
export function ProfileForm({ profile, origin }: { profile: Profile; origin: string }) {
  const t = useTranslations("teach.profile");
  const tb = useTranslations("teach.editor.bar");
  const locale = useLocale();
  const publicId = useId();
  const file = useRef<HTMLInputElement>(null);
  const [slug, setSlug] = useState(profile.slug ?? "");
  const [isPublic, setPublic] = useState(profile.public);
  const [photo, setPhoto] = useState<string | null>(profile.photoMediaId ?? null);
  const [bio, setBio] = useState<Record<Locale, string>>({
    uz: profile.bio.uz ?? "",
    ru: profile.bio.ru ?? "",
    en: profile.bio.en ?? "",
  });
  /** What the API has: the address of the page as it was saved. */
  const [stored, setStored] = useState(profile);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [slugProblem, setSlugProblem] = useState<"slugBad" | "slugTaken" | null>(null);
  const [photoNote, setPhotoNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const [uploading, startUpload] = useTransition();
  const touched = () => {
    setResult(null);
    setSlugProblem(null);
  };

  const upload = (chosen: File | undefined) => {
    if (!chosen) return;
    if (!IMAGE_TYPES.includes(chosen.type)) {
      setPhotoNote({ ok: false, text: t("photoWrongType") });
      return;
    }
    if (chosen.size > IMAGE_MAX_BYTES) {
      setPhotoNote({ ok: false, text: t("photoTooLarge") });
      return;
    }
    setPhotoNote(null);
    startUpload(async () => {
      const form = new FormData();
      form.set("file", chosen);
      const answer = await uploadTeacherImage(form);
      startUpload(() => {
        if (answer.ok) {
          setPhoto(answer.data.id);
          setPhotoNote({ ok: true, text: t("photoUploaded") });
        } else {
          setResult(answer);
        }
      });
    });
  };

  const save = () => {
    touched();
    if (!TEACHER_SLUG.test(slug.trim())) {
      setSlugProblem("slugBad");
      return;
    }
    startTransition(async () => {
      const answer = await saveTeacherProfile({
        slug: slug.trim(),
        public: isPublic,
        photoMediaId: photo,
        bio,
      });
      startTransition(() => {
        if (answer.ok) {
          setStored(answer.data);
          setPhotoNote(null);
          setResult(answer);
        } else if (answer.code === "slug-taken") {
          setSlugProblem("slugTaken");
        } else if (answer.fields?.some((field) => field.replace(/^\//, "") === "slug")) {
          setSlugProblem("slugBad");
        } else {
          setResult(answer);
        }
      });
    });
  };

  const shown = stored.public && !stored.hiddenByAdmin && stored.slug;
  const address = stored.slug
    ? `${origin}${localizedHref(locale as Locale, routes.teacherPage(stored.slug))}`
    : null;
  return (
    <form
      noValidate
      className="flex max-w-[680px] flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <Field
        label={t("slug")}
        hint={t("slugHint")}
        error={slugProblem ? t(slugProblem) : undefined}
      >
        <Input
          size="md"
          className="font-mono"
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-required
          maxLength={41}
          value={slug}
          onChange={(event) => {
            setSlug(event.target.value);
            touched();
          }}
        />
      </Field>
      {address ? (
        <p className="text-14 text-muted m-0" data-testid="profile-address">
          {t("address")} <span className="text-body font-mono wrap-anywhere">{address}</span>{" "}
          {shown && stored.slug ? (
            <Link
              href={routes.teacherPage(stored.slug)}
              className="text-accent hover:text-accent-hover touch-target underline underline-offset-2"
            >
              {t("view")}
            </Link>
          ) : (
            <span>{t("notShown")}</span>
          )}
        </p>
      ) : null}

      <div className="flex items-start gap-3.5">
        <Switch
          id={publicId}
          checked={isPublic}
          onCheckedChange={(on) => {
            setPublic(on);
            touched();
          }}
          aria-describedby={`${publicId}-hint`}
          className="mt-0.5"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor={publicId} className="text-15 text-fg cursor-pointer font-semibold">
            {t("public")}
          </label>
          <span id={`${publicId}-hint`} className="text-13 text-subtle">
            {t("publicHint")}
          </span>
        </div>
      </div>

      <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
        <legend className="text-14 text-body mb-2 p-0">{t("photo")}</legend>
        <div className="flex flex-wrap items-center gap-4">
          {photo ? (
            // An upload of the teacher's own, served by this app; its size is not known here.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mediaHref(photo)}
              alt={t("photoCurrent")}
              width={96}
              height={96}
              className="border-line-strong size-24 rounded-full border object-cover"
            />
          ) : (
            <span className="border-line-strong text-12 text-subtle flex size-24 items-center justify-center rounded-full border text-center">
              {t("photoNone")}
            </span>
          )}
          <div className="flex min-w-0 flex-col gap-2.5">
            <input
              ref={file}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              data-testid="profile-photo-file"
              onChange={(event) => {
                upload(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <span className="flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="md"
                loading={uploading}
                onClick={() => file.current?.click()}
              >
                {t(photo ? "photoReplace" : "photoChoose")}
              </Button>
              {photo ? (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={uploading}
                  onClick={() => {
                    setPhoto(null);
                    setPhotoNote(null);
                    touched();
                  }}
                >
                  {t("photoRemove")}
                </Button>
              ) : null}
            </span>
            <span className="text-13 text-subtle">{t("photoHint")}</span>
            <span role="status" className="text-13 empty:hidden">
              {uploading ? (
                t("photoUploading")
              ) : photoNote ? (
                <span className={photoNote.ok ? "text-green-light" : "text-danger"}>
                  {photoNote.text}
                </span>
              ) : null}
            </span>
          </div>
        </div>
      </fieldset>

      <fieldset className="m-0 flex min-w-0 flex-col gap-3.5 border-0 p-0">
        <legend className="text-14 text-body mb-2 p-0">{t("bio")}</legend>
        <p className="text-13 text-subtle m-0">{t("bioHint")}</p>
        {locales.map((language) => (
          <Field
            key={language}
            label={t.rich("bioIn", {
              language: localeNames[language],
              // A language's own name, said in that language.
              content: (chunks) => <span lang={language}>{chunks}</span>,
            })}
          >
            <Textarea
              lang={language}
              rows={5}
              maxLength={BIO_MAX}
              value={bio[language]}
              onChange={(event) => {
                setBio({ ...bio, [language]: event.target.value });
                touched();
              }}
            />
          </Field>
        ))}
      </fieldset>

      <FormError result={result} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="md" loading={pending} disabled={uploading}>
          {t("save")}
        </Button>
        <SaveStatus
          saving={pending}
          savingLabel={tb("saving")}
          saved={result?.ok === true}
          savedLabel={t("saved")}
        />
      </div>
    </form>
  );
}
