import { Button, Field, Input } from "@kubesec/ui/core";
import { useState } from "react";
import { Layout } from "../components/Layout";
import {
  AuthTabs,
  Heading,
  Notice,
  PASSWORD_RULE_ID,
  PasswordRule,
  ServerText,
  SUBMIT,
  useSending,
} from "../components/parts";
import type { I18n } from "../i18n";
import type { KcContext } from "../KcContext";

/** "Ism familiya" is one field in the design; the server stores a first and a last name. */
export function splitName(full: string): { firstName: string; lastName: string } {
  const [firstName = "", ...rest] = full.trim().split(/\s+/);
  return { firstName, lastName: rest.join(" ") };
}

/** Auth.dc.html "register". */
export function Register({
  kcContext,
  i18n,
}: {
  kcContext: Extract<KcContext, { pageId: "register.ftl" }>;
  i18n: I18n;
}) {
  const { msg, msgStr } = i18n;
  const { url, profile, message, messagesPerField, passwordRequired } = kcContext;
  const value = (name: string) => profile.attributesByName[name]?.value ?? "";
  const [name, setName] = useState(() => [value("firstName"), value("lastName")].join(" ").trim());
  const [password, setPassword] = useState("");
  const sending = useSending();
  const { firstName, lastName } = splitName(name);

  const error = (a: string, b: string) =>
    messagesPerField.existsError(a, b) ? (
      <ServerText html={messagesPerField.getFirstError(a, b)} />
    ) : undefined;

  return (
    <Layout
      kcContext={kcContext}
      i18n={i18n}
      title={msgStr("doRegister")}
      tabs={
        <AuthTabs
          i18n={i18n}
          active="register"
          loginUrl={url.loginUrl}
          // This page; the server gives no address for it here.
          registerUrl="#"
        />
      }
    >
      <Heading>{msg("ksRegisterTitle")}</Heading>
      {messagesPerField.exists("global") ? <Notice message={message} /> : null}
      <form
        action={url.registrationAction}
        method="post"
        className="flex flex-col gap-5"
        onSubmit={sending.onSubmit}
      >
        <Field label={msg("ksName")} error={error("firstName", "lastName")}>
          <Input
            tone="card"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            placeholder={msgStr("ksNamePlaceholder")}
            aria-invalid={messagesPerField.existsError("firstName", "lastName")}
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            required
          />
        </Field>
        <input type="hidden" name="firstName" value={firstName} />
        <input type="hidden" name="lastName" value={lastName} />
        <Field label={msg("email")} error={error("email", "username")}>
          <Input
            tone="card"
            type="email"
            name="email"
            defaultValue={value("email")}
            autoComplete="email"
            placeholder={msgStr("ksEmailPlaceholder")}
            aria-invalid={messagesPerField.existsError("email", "username")}
            required
          />
        </Field>
        {passwordRequired ? (
          <>
            <div className="flex flex-col gap-2">
              <Field label={msg("password")} error={error("password", "password-confirm")}>
                <Input
                  tone="card"
                  type="password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder={msgStr("ksPasswordPlaceholder")}
                  aria-invalid={messagesPerField.existsError("password", "password-confirm")}
                  aria-describedby={PASSWORD_RULE_ID}
                  required
                />
              </Field>
              <PasswordRule i18n={i18n} policies={kcContext.passwordPolicies} />
            </div>
            {/* The design asks for the password once; the server wants it twice. */}
            <input type="hidden" name="password-confirm" value={password} />
          </>
        ) : null}
        <Button type="submit" size="xl" className={SUBMIT} loading={sending.loading()}>
          {msg("ksRegisterCta")}
        </Button>
      </form>
    </Layout>
  );
}
