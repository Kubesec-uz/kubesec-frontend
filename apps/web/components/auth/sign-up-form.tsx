"use client";

import type { ActionFailure } from "@kubesec/api-client/result";
import { Button, Field, Input, Select } from "@kubesec/ui";
import { useLocale, useTranslations } from "next-intl";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { useProblemText } from "@/components/form-error";
import { localeNames, locales } from "@/i18n/config";
import { Link } from "@/i18n/navigation";
import { signUp, type SignUpState } from "@/lib/actions/sign-up";
import { routes } from "@/lib/routes";

const FIELDS = ["code", "name", "email"] as const;
type FieldName = (typeof FIELDS)[number];

/** The fields a failure is about; none when it is about the whole request. */
function wrongFields(failure: ActionFailure | undefined): FieldName[] {
  if (failure?.code === "invite-code-invalid") return ["code"];
  if (failure?.error !== "validation") return [];
  return FIELDS.filter((field) => failure.fields?.includes(field));
}

/**
 * Signing up during the closed beta: an invite code, a name, an e-mail address and a language. The
 * password is set through the e-mailed link, on the themed page of the identity server.
 *
 * The form is a POST also before the page's script runs, so neither the code nor the address can
 * end up in an address line or in a log. Once it runs, `onSubmit` sends it, because React empties
 * a form after its `action`.
 */
export function SignUpForm() {
  const t = useTranslations("auth.signUp");
  const page = useLocale();
  const problemText = useProblemText();
  const [state, send, pending] = useActionState<SignUpState, FormData>(signUp, {
    step: "form",
    values: { code: "", name: "", email: "", locale: page },
  });

  if (state.step === "sent") return <Sent email={state.email} />;

  const { values, failure } = state;
  const wrong = wrongFields(failure);
  const error = (field: FieldName) => (wrong.includes(field) ? t(`wrong.${field}`) : undefined);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-30 text-fg m-0 font-bold">{t("title")}</h1>
        <p className="text-15 text-muted m-0 leading-[1.6]">{t("lead")}</p>
      </div>
      <form
        action={send}
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          const form = new FormData(event.currentTarget);
          startTransition(() => send(form));
        }}
        className="flex flex-col gap-[18px]"
      >
        <Field label={t("code")} error={error("code")}>
          <Input
            tone="card"
            name="code"
            required
            maxLength={64}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            defaultValue={values.code}
            className="placeholder:text-subtle font-mono uppercase"
          />
        </Field>
        <Field label={t("name")} error={error("name")}>
          <Input
            tone="card"
            name="name"
            required
            maxLength={80}
            autoComplete="name"
            defaultValue={values.name}
          />
        </Field>
        <Field label={t("email")} hint={t("emailHint")} error={error("email")}>
          <Input
            tone="card"
            type="email"
            name="email"
            required
            maxLength={254}
            autoComplete="email"
            defaultValue={values.email}
          />
        </Field>
        <Field label={t("locale")} hint={t("localeHint")}>
          <Select tone="card" name="locale" defaultValue={values.locale}>
            {locales.map((locale) => (
              <option key={locale} value={locale} lang={locale}>
                {localeNames[locale]}
              </option>
            ))}
          </Select>
        </Field>
        {failure && wrong.length === 0 ? (
          <p role="alert" className="text-14 text-warning m-0 leading-[1.5]">
            {failure.code === "rate-limited" ? t("rateLimited") : problemText(failure)}
          </p>
        ) : null}
        <Button type="submit" size="xl" loading={pending} className="w-full py-[14px]">
          {t("submit")}
        </Button>
      </form>
      <p className="text-14 text-muted m-0">
        {t.rich("haveAccount", {
          link: (chunks) => (
            <Link
              href={routes.login}
              className="text-accent hover:text-accent-hover underline underline-offset-4"
            >
              {chunks}
            </Link>
          ),
        })}
      </p>
    </div>
  );
}

/**
 * After the form. The same page whether or not the address had an account, so it always says what
 * to do when no e-mail comes: "Forgot password" sends a link to an account without a password too.
 */
function Sent({ email }: { email: string }) {
  const t = useTranslations("auth.signUp.sent");
  const heading = useRef<HTMLHeadingElement>(null);
  // The form that had the focus is gone.
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="flex flex-col gap-5">
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-heading text-30 text-fg m-0 font-bold outline-none"
      >
        {t("title")}
      </h1>
      <p className="text-15 text-body m-0 leading-[1.6]">
        {t.rich("text", {
          email,
          b: (chunks) => <strong className="text-fg wrap-anywhere">{chunks}</strong>,
        })}
      </p>
      <div className="border-line bg-card flex flex-col gap-2 rounded-md border p-4">
        <h2 className="text-15 text-fg m-0 font-semibold">{t("nothingTitle")}</h2>
        <p className="text-14 text-muted m-0 leading-[1.6]">{t("nothing")}</p>
        <Link
          href={routes.forgotPassword}
          prefetch={false}
          className="text-14 text-accent hover:text-accent-hover flex min-h-11 items-center self-start"
        >
          {t("newLink")}
        </Link>
      </div>
      <Button asChild size="xl" className="w-full py-[14px]">
        <Link href={routes.login}>{t("signIn")}</Link>
      </Button>
    </div>
  );
}
