"use server";

import { createApiClient, unwrap } from "@kubesec/api-client";
import { actionFailure, type ActionFailure } from "@kubesec/api-client/result";
import { getLocale } from "next-intl/server";
import { headers } from "next/headers";
import { isLocale, type Locale } from "@/i18n/config";
import { visitorHeaders } from "@/lib/visitor";

/** What was typed: the form shows it again when the answer is an error. */
export type SignUpValues = { code: string; name: string; email: string; locale: Locale };
export type SignUpState =
  | { step: "form"; values: SignUpValues; failure?: ActionFailure }
  /** Also when the address has an account: core-api does not tell, and neither does the page. */
  | { step: "sent"; email: string };

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};

/**
 * Signs up with an invite code during the closed beta (`POST /api/v1/sign-up`, backend D-289).
 * Asked without the session of whoever is signed in here: the new account is not theirs.
 */
export async function signUp(_previous: SignUpState, form: FormData): Promise<SignUpState> {
  const [page, from] = await Promise.all([getLocale(), headers()]);
  const locale = text(form, "locale");
  const values: SignUpValues = {
    code: text(form, "code"),
    name: text(form, "name"),
    email: text(form, "email"),
    locale: isLocale(locale) ? locale : page,
  };
  const api = createApiClient({
    baseUrl: process.env.KUBESEC_API_URL || "http://127.0.0.1:8080",
    locale: page,
  });
  try {
    await unwrap(api.POST("/api/v1/sign-up", { body: values, headers: visitorHeaders(from) }));
  } catch (error) {
    return { step: "form", values, failure: actionFailure(error) };
  }
  return { step: "sent", email: values.email };
}
