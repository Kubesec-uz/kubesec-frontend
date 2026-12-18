import { i18nBuilder } from "keycloakify/login";
import type { ThemeName } from "../kc.gen";

/*
 * Uzbek is the only language of the pages. The server has no Uzbek, so i18n.uz.ts carries its
 * whole default set; below are the texts only our pages use, and the server's newer messages.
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
      // Messages of the server (26.8.2) that are newer than keycloakify's default set. Without
      // them these show in English. test/wording.test.ts lists the server's keys.
      accountPermanentlyDisabledMessage: "Email yoki parol notoʻgʻri.",
      accountPermanentlyDisabledMessageTotp: "Kod notoʻgʻri.",
      accountTemporarilyDisabledMessageTotp: "Kod notoʻgʻri.",
      accountUpdatedTitle: "Hisob yangilandi",
      clientDelegationScopeConsentText: "{0} sizning nomingizdan ishlashiga ruxsat berasizmi?",
      "code-clipboard-label": "Kodni koʻrsatish",
      "code-copy-failure": "Kodni nusxalab boʻlmadi",
      "code-copy-label": "Nusxalash",
      "code-copy-success": "Kod nusxalandi",
      codeSuccess: "Tasdiqlash kodi",
      confirmAccountLinkingBody:
        "Hisoblarni bogʻlasangiz, {1} orqali {0} hisobi bilan ham kira olasiz. Buni siz boshlamagan boʻlsangiz yoki hisoblarni bogʻlashni xohlamasangiz, davom etmang.",
      confirmEmailAddressVerificationHeader: "Emailni tasdiqlash",
      credentialOfferStep1:
        "{0} hujjatini olish uchun quyidagi QR-kodni raqamli hamyoningiz bilan skanerlang (hamyon boshqa qurilmada boʻlsa).",
      credentialOfferStep2: "{0} hujjati hamyoningizga tushgach, kirishni davom ettiring.",
      credentialOfferTitle: "{0} hujjatini oling",
      credentialOfferUri: "Taklif havolasi",
      did: "Identifikator (DID)",
      doSwitchOrganization: "Tashkilotni almashtirish",
      emailVerificationCancelled:
        "Bu emailni tasdiqlash soʻrovi administrator tomonidan bekor qilingan.",
      emailVerificationPending:
        "{0} manziliga tasdiqlash xati yuborildi. Xatni qayta yuborish uchun hech narsani oʻzgartirmasdan yuboring yoki boshqa email kiriting.",
      emailVerifiedAlreadyMessageHeader: "Email tasdiqlangan",
      emailVerifiedMessageHeader: "Email tasdiqlandi",
      emailVerifyInstruction4:
        "Emailingizni tasdiqlash uchun {0} manziliga koʻrsatmalar bilan xat yuboramiz.",
      emailVerifyResend: "Tasdiqlash xatini qayta yuborish",
      emailVerifySend: "Tasdiqlash xatini yuborish",
      emailVerifySendCooldown: "Xatni qayta yuborishdan oldin {0} soniya kuting.",
      "error-non-ascii-local-part-email":
        "Email manzilining @ belgisigacha boʻlgan qismida faqat lotin harflari, raqamlar va oddiy belgilar boʻlishi mumkin.",
      "identity-provider-login-label-divider": "yoki quyidagi orqali kiring",
      identityProviderAlreadyLinkedToCurrentUserMessage:
        "Hisobingiz {0} bilan allaqachon bogʻlangan.",
      identityProviderLinkConfirmedAlreadyMessage:
        "Hisobingizni {0} dagi {1} hisobi bilan bogʻlash allaqachon tasdiqlangan.",
      identityProviderLinkConfirmedAlreadyMessageHeader:
        "Hisoblarni bogʻlash allaqachon tasdiqlangan",
      identityProviderLinkSuccessHeader: "Hisoblar bogʻlandi",
      naturalPersonScopeConsentText: "Jismoniy shaxs haqidagi tasdiqlanadigan hujjat",
      notMemberOfAnyOrganization: "Foydalanuvchi hech qaysi tashkilot aʼzosi emas",
      notMemberOfOrganization: "Foydalanuvchi {0} tashkiloti aʼzosi emas",
      oid4vpLoginTitle: "Hamyoningiz orqali kiring",
      oid4vpOpenWalletApp: "Hamyon ilovasini ochish",
      oid4vpQrCodeAlt: "Boshqa qurilmadagi hamyon orqali kirish uchun QR-kod",
      oid4vpQrExpired: "QR-kod endi amal qilmaydi. Kirishni qaytadan boshlash uchun",
      oid4vpScanQrCode: "Boshqa qurilmadagi hamyon ilovasi bilan shu kodni skanerlang",
      oid4vpScanQrCodeTitle: "QR-kodni skanerlang",
      orLabel: "yoki",
      orgDisabledMessage: "Tashkilot hozir mavjud emas va yangi aʼzolarni qabul qila olmaydi.",
      orgMemberAlready: "Siz allaqachon {1} tashkiloti aʼzosisiz.",
      "recovery-authn-codes-display-name": "Zaxira kirish kodi",
      "recovery-authn-codes-help-text":
        "Avval yaratilgan roʻyxatdagi zaxira kodlardan birini kiriting.",
      "requiredAction.UPDATE_EMAIL": "Emailni yangilash",
      "requiredAction.VERIFY_PROFILE": "Profilni tekshirish",
      "requiredAction.delete_account": "Hisobni oʻchirish",
      "requiredAction.delete_credential": "Kirish usulini oʻchirish",
      "requiredAction.idp_link": "Tashqi hisobni bogʻlash",
      "requiredAction.update_user_locale": "Tilni yangilash",
      "requiredAction.webauthn-register": "Kirish kalitini roʻyxatdan oʻtkazish",
      signInWithProvider: "{0} orqali kirish",
      staleInviteOrgLink:
        "Bu havola endi amal qilmaydi: muddati tugagan yoki u allaqachon ishlatilgan.",
      traceIdSupportMessage:
        "Qoʻllab-quvvatlash xizmatiga murojaat qilsangiz, ushbu identifikatorni ayting: {0}",
      userDelegationScopeConsentText: "Kirish huquqini administrator {0} ga topshirasizmi?",
      "webauthn-error-api-invalid-state": "Bu kirish kaliti allaqachon roʻyxatdan oʻtgan.",
      "webauthn-error-api-not-allowed":
        "Kirish kaliti bilan amalga ruxsat berilmadi yoki vaqt tugadi. Soʻrovni bekor qilgan, uzoq kutgan boʻlishingiz yoki bu amal bu yerda ruxsat etilmagan boʻlishi mumkin. Qayta urinib koʻring.",
      "webauthn-error-api-security":
        "Kirish kaliti bilan ishlashda xavfsizlik xatosi yuz berdi. Toʻgʻri saytda ekaningizni tekshirib, qayta urinib koʻring.",
      "webauthn-error-bad-challenge": "Kirish kaliti soʻrovi mos kelmadi yoki muddati tugadi.",
      "webauthn-error-bad-origin": "Kirish kaliti manbasi mos kelmadi.",
      "webauthn-error-bad-rpid": "Kirish kaliti sayt identifikatori mos kelmadi.",
      "webauthn-error-bad-signature": "Kirish kaliti imzosi tasdiqlanmadi.",
      "webauthn-error-duplicated-device": "Shu nomdagi qurilma allaqachon mavjud.",
      "webauthn-error-registration-aaguid-attestation-required":
        "Tashkilotingiz faqat tasdiqlangan xavfsizlik kalitlarini qabul qiladi. «none» attestatsiya formati qabul qilinmaydi: attestatsiya beradigan kalitdan foydalaning.",
      "webauthn-error-registration-attachment-mismatch":
        "Tashkilotingiz boshqa turdagi xavfsizlik kalitini talab qiladi (ulanish turi «{0}» mos emas). Toʻgʻri turdagi kalitdan foydalaning.",
      "webauthn-error-registration-not-allowed-aaguid":
        "Bu xavfsizlik kaliti modeliga ruxsat yoʻq (AAGUID {0}). Boshqa kalitdan foydalaning.",
      "webauthn-error-user-not-present": "Qurilmada tasdiqlashingiz kerak.",
      "webauthn-error-user-not-verified": "Foydalanuvchini tasdiqlash talab qilinadi.",
    },
  })
  .build();

type I18n = typeof ofTypeI18n;

export { useI18n, type I18n };
