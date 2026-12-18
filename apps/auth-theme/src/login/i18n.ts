import { i18nBuilder } from "keycloakify/login";
import type { ThemeName } from "../kc.gen";

/*
 * Uzbek is the only language of the pages. The server has no Uzbek, so i18n.uz.ts carries its
 * whole default set; the texts below are the ones only our pages use.
 * The build evaluates both arguments as they are written here: keep them plain literals.
 */
// `ofTypeI18n` exists only to give the I18n type below.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { useI18n, ofTypeI18n } = i18nBuilder
  .withThemeName<ThemeName>()
  .withExtraLanguages({
    uz: { label: "Oʻzbekcha", getMessages: () => import("./i18n.uz") },
  })
  .withCustomTranslations({
    uz: {
      ksSite: "KubeSec.uz",
      ksLogoHome: "KubeSec.uz — bosh sahifa",
      ksPanelTitle: "Klasteringiz xavfsizligi sizdan boshlanadi.",
      ksTerminalOpening: "→ sessiya ochilmoqda…",
      ksTerminalWelcome: "✓ xush kelibsiz",
      ksCopyright: "© 2026 KubeSec.uz",
      ksTabs: "Kirish yoki roʻyxatdan oʻtish",
      ksLoginTitle: "Qaytganingizdan xursandmiz",
      ksRegisterTitle: "Hisob yarating",
      ksName: "Ism familiya",
      ksNamePlaceholder: "Ismingiz",
      ksEmailPlaceholder: "siz@misol.uz",
      ksPasswordPlaceholder: "Parolingiz",
      ksNewPasswordPlaceholder: "Yangi parol oʻylab toping",
      ksOr: "yoki",
      ksGithub: "GitHub orqali",
      ksBackToLogin: "← Kirishga qaytish",
      ksBackToSite: "← Saytga qaytish",
      ksForgotTitle: "Parolni tiklash",
      ksForgotCta: "Havolani yuborish",
      ksCheckEmailTitle: "Emailingizni tekshiring",
      ksCheckEmailReset:
        "Bu email bilan hisob mavjud boʻlsa, unga parolni tiklash havolasini yubordik. Xatdagi havolani oching.",
      ksCheckEmailVerify:
        "{0} manziliga tasdiqlash havolasini yubordik. Xatdagi havolani oching — hisobingiz tasdiqlanadi.",
      ksCheckEmailSpam: "Xat bir necha daqiqada kelmasa, “Spam” jildini ham tekshiring.",
      ksResend: "Xatni qayta yuborish",
      ksNewPasswordCta: "Parolni saqlash",
      ksOtpTitle: "Bir martalik kodni kiriting",
      ksOtpText: "Autentifikator ilovangizdagi 6 xonali kodni kiriting.",
      ksOtpDigit: "Kod raqami",
      ksOtpCta: "Tasdiqlash",
      ksOtherAccount: "Boshqa hisob bilan kirish",
      ksTotpText:
        "Xodimlar hisobi ikki bosqichli himoya bilan ishlaydi. Autentifikator ilovasini bir marta sozlang.",
      ksTotpQrAlt: "Autentifikator ilovasi uchun QR-kod",
      ksTotpCta: "Sozlashni yakunlash",
      ksErrorTitle: "Xatolik yuz berdi",
      ksExpiredText: "Sahifa uzoq vaqt ochiq qolgani uchun muddati tugadi.",
      ksDone: "Tayyor",
    },
  })
  .build();

type I18n = typeof ofTypeI18n;

export { useI18n, type I18n };
