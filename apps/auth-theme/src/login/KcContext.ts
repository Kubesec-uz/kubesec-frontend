import type { ExtendKcContext } from "keycloakify/login";
import type { PasswordPolicies } from "keycloakify/login/KcContext/KcContext";
import type { KcEnvName, ThemeName } from "../kc.gen";

export type KcContextExtension = {
  themeName: ThemeName;
  properties: Record<KcEnvName, string>;
};

export type KcContextExtensionPerPage = {
  // The server sends it here too; keycloakify's type has it for the sign-up page only.
  "login-update-password.ftl": { passwordPolicies?: PasswordPolicies };
};

export type KcContext = ExtendKcContext<KcContextExtension, KcContextExtensionPerPage>;
