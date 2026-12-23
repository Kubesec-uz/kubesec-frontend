"use client";

import type { Schemas } from "@kubesec/api-client";
import type { ActionResult } from "@kubesec/api-client/result";
import { Button } from "@kubesec/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { FormError } from "@/components/form-error";
import { UnsavedGuard } from "@/components/forms/unsaved-guard";
import { importChallenge, validateChallengeYaml } from "@/lib/actions/ctf";
import { outlineButton } from "@/lib/buttons";
import { routes } from "@/lib/navigation";

type Validation = Schemas["TemplateValidation"];

/**
 * A challenge as YAML (backend D-232), checked like a lab template: "Tekshirish" asks the API's
 * validator, which names every error with its line and column. Importing validates first and
 * imports only valid YAML: it replaces the challenge with the file's id (else its slug), else
 * creates a draft. A `flag.value` in the file is hashed by the API at once.
 */
export function ChallengeImport() {
  const t = useTranslations("ctf.yaml");
  const [text, setText] = useState("");
  const [validation, setValidation] = useState<Validation | null>(null);
  const [failure, setFailure] = useState<ActionResult | null>(null);
  const [busy, setBusy] = useState<"validate" | "import" | null>(null);
  const [pending, startTransition] = useTransition();
  const latest = useRef("");
  const ids = { editor: useId(), result: useId() };

  const run = (what: "validate" | "import") => {
    setFailure(null);
    setValidation(null);
    setBusy(what);
    startTransition(async () => {
      const sent = text;
      const checked = await validateChallengeYaml(sent);
      // Edited meanwhile: the answer is about text that is gone.
      if (latest.current !== sent) return setBusy(null);
      if (!checked.ok) setFailure(checked);
      else setValidation(checked.data);
      if (what === "import" && checked.ok && checked.data.valid) {
        const result = await importChallenge(sent);
        // Only failures come back: an imported challenge opens its own page.
        if (!result.ok) setFailure(result);
      }
      setBusy(null);
    });
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.editor} className="text-14 text-body">
          {t("source")}
        </label>
        <textarea
          id={ids.editor}
          lang="uz"
          value={text}
          rows={20}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          aria-describedby={ids.result}
          aria-invalid={validation ? !validation.valid : undefined}
          onChange={(event) => {
            setText(event.target.value);
            latest.current = event.target.value;
            setValidation(null);
          }}
          className="border-line-strong bg-code text-13 text-body focus-visible:border-accent rounded-md border px-3 py-3 font-mono leading-[22px]"
        />
        <span className="text-13 text-subtle">{t("sourceHint")}</span>
      </div>
      <div id={ids.result} role="status" className="flex flex-col gap-2 empty:hidden">
        {validation?.valid ? <span className="text-14 text-green-light">{t("valid")}</span> : null}
        {validation && !validation.valid ? (
          <>
            <span className="text-14 text-danger font-medium">
              {t("invalid", { n: validation.errors.length })}
            </span>
            <ul aria-label={t("errorsTitle")} className="m-0 flex list-none flex-col gap-1.5 p-0">
              {validation.errors.map((error, i) => (
                <li
                  key={i}
                  className="border-line bg-surface text-14 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-md border px-3 py-2"
                >
                  <span className="text-muted font-mono">
                    {error.line && error.column
                      ? t("lineColumn", { line: error.line, column: error.column })
                      : error.line
                        ? t("line", { line: error.line })
                        : t("noLine")}
                  </span>
                  {/* The validator's text, in the language of the request (D-19.24). */}
                  <span className="text-body wrap-anywhere">{error.message}</span>
                  {error.path ? (
                    <code className="text-13 text-subtle font-mono">{error.path}</code>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
      <FormError result={failure} />
      <div className="flex flex-wrap gap-2.5">
        <Button asChild {...outlineButton}>
          <Link href={routes.ctfChallenges}>{t("cancel")}</Link>
        </Button>
        <Button
          type="button"
          {...outlineButton}
          loading={pending && busy === "validate"}
          disabled={pending || text.trim() === ""}
          onClick={() => run("validate")}
        >
          {t("validate")}
        </Button>
        <Button
          type="button"
          loading={pending && busy === "import"}
          disabled={pending || text.trim() === ""}
          onClick={() => run("import")}
        >
          {t("import")}
        </Button>
      </div>
      <UnsavedGuard dirty={text.trim() !== "" && busy !== "import"} />
    </div>
  );
}
