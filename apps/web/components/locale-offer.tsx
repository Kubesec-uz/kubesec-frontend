import { getTranslations } from "next-intl/server";
import { getSessionUser } from "@/auth";
import { localeOffer, profileLocale } from "@/i18n/profile-locale";
import { LocaleOfferCard } from "./locale-offer-card";

/**
 * The one-time question after a language was picked on the sign-in page for an account whose
 * profile has another (D-19.50): "Use English from now on?". It is asked in the picked language
 * (`lang`), since that is the one the user just chose to read; the page stays in its own. Nothing
 * changes until they answer.
 */
export async function LocaleOffer() {
  const [offer, profile] = await Promise.all([localeOffer(), profileLocale()]);
  if (!offer || !profile || offer === profile || !(await getSessionUser())) return null;
  const t = await getTranslations({ locale: offer, namespace: "localeOffer" });
  const current = t(`language.${profile}`);
  return (
    <LocaleOfferCard
      offer={offer}
      title={t("title")}
      text={t("text", { profile: current })}
      accept={t("accept")}
      keep={t("keep", { profile: current })}
      failed={t("failed")}
    />
  );
}
