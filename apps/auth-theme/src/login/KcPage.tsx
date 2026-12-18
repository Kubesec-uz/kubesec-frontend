import { buttonVariants, inputVariants } from "@kubesec/ui/core";
import type { ClassKey } from "keycloakify/login";
import DefaultPage from "keycloakify/login/DefaultPage";
import { lazy, Suspense } from "react";
import type { I18n } from "./i18n";
import { useI18n } from "./i18n";
import type { KcContext } from "./KcContext";
import { ConfigTotp } from "./pages/ConfigTotp";
import { ErrorPage } from "./pages/ErrorPage";
import { Info } from "./pages/Info";
import { Login } from "./pages/Login";
import { LogoutConfirm } from "./pages/LogoutConfirm";
import { Otp } from "./pages/Otp";
import { PageExpired } from "./pages/PageExpired";
import { Register } from "./pages/Register";
import { ResetPassword } from "./pages/ResetPassword";
import { UpdatePassword } from "./pages/UpdatePassword";
import { VerifyEmail } from "./pages/VerifyEmail";
import Template from "./Template";

const UserProfileFormFields = lazy(() => import("keycloakify/login/UserProfileFormFields"));

/** Our look for the stock forms of pages without a design (see Template.tsx). */
const classes = {
  kcFormClass: "flex flex-col gap-5",
  kcFormGroupClass: "flex flex-col gap-2",
  kcLabelClass: "text-14 text-body",
  kcInputClass: inputVariants({ tone: "card" }),
  kcInputErrorMessageClass: "text-13 text-danger",
  kcInputHelperTextBeforeClass: "text-13 text-subtle",
  kcInputHelperTextAfterClass: "text-13 text-subtle",
  kcFormButtonsClass: "flex flex-col gap-3",
  kcButtonClass:
    "inline-flex items-center justify-center rounded-pill border px-[23px] py-[12px] font-body text-15",
  kcButtonPrimaryClass: "border-transparent bg-gradient-cta font-semibold text-base",
  kcButtonDefaultClass: "border-line-stronger bg-transparent text-fg",
  kcButtonBlockClass: "w-full",
  kcFormSocialAccountListClass: "m-0 flex list-none flex-wrap gap-3 p-0",
  kcFormSocialAccountListButtonClass: buttonVariants({ variant: "outline", size: "lg" }),
} satisfies { [key in ClassKey]?: string };

export default function KcPage({ kcContext }: { kcContext: KcContext }) {
  const { i18n } = useI18n({ kcContext });
  return <Suspense>{page(kcContext, i18n)}</Suspense>;
}

function page(kcContext: KcContext, i18n: I18n) {
  switch (kcContext.pageId) {
    case "login.ftl":
      return <Login kcContext={kcContext} i18n={i18n} />;
    case "register.ftl":
      // Terms or a captcha are not in the design: the stock form knows how to show them.
      if (kcContext.termsAcceptanceRequired || kcContext.recaptchaRequired) break;
      return <Register kcContext={kcContext} i18n={i18n} />;
    case "login-reset-password.ftl":
      return <ResetPassword kcContext={kcContext} i18n={i18n} />;
    case "login-update-password.ftl":
      return <UpdatePassword kcContext={kcContext} i18n={i18n} />;
    case "login-verify-email.ftl":
      return <VerifyEmail kcContext={kcContext} i18n={i18n} />;
    case "login-otp.ftl":
      return <Otp kcContext={kcContext} i18n={i18n} />;
    case "login-config-totp.ftl":
      return <ConfigTotp kcContext={kcContext} i18n={i18n} />;
    case "login-page-expired.ftl":
      return <PageExpired kcContext={kcContext} i18n={i18n} />;
    case "logout-confirm.ftl":
      return <LogoutConfirm kcContext={kcContext} i18n={i18n} />;
    case "info.ftl":
      return <Info kcContext={kcContext} i18n={i18n} />;
    case "error.ftl":
      return <ErrorPage kcContext={kcContext} i18n={i18n} />;
  }
  return (
    <DefaultPage
      kcContext={kcContext}
      i18n={i18n}
      classes={classes}
      Template={Template}
      doUseDefaultCss={false}
      UserProfileFormFields={UserProfileFormFields}
      doMakeUserConfirmPassword={false}
    />
  );
}
