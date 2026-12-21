import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { emailTexts, LANGUAGES } from "../scripts/texts";

const template = readFileSync(join(__dirname, "../src/email/html/template.ftl"), "utf8");

const tokenFile = (name: string) =>
  readFileSync(join(__dirname, "../../../packages/tokens/src", name), "utf8");
const tokenColours = new Set(
  [tokenFile("design-tokens.json"), tokenFile("extensions.json")].flatMap((json) =>
    (json.match(/#[0-9A-Fa-f]{6}\b/g) ?? []).map((hex) => hex.toUpperCase()),
  ),
);

describe("e-mail frame", () => {
  it("is white and draws the wordmark as the v2.4 Logo board does on a light background", () => {
    expect(template).toMatch(/<meta name="color-scheme" content="light">/);
    expect(template).toMatch(/<body style="[^"]*background-color:#FFFFFF;/);
    // "KubeSec" dark, ".uz" the light-background green (frontend D-18.2).
    expect(template).toMatch(/color:#07090F;">KubeSec<span style="color:#078A57;">\.uz<\/span>/);
    // The dark-background green belongs to dark surfaces only.
    expect(template).not.toMatch(/#10D47A/i);
  });

  it("passes plain strings to msg(), never text captured as HTML markup", () => {
    // In the HTML e-mails <#assign x>…</#assign> captures markup, and msg("…", x) prints it as
    // "markupOutput(format=HTML, …)" (seen in Mailpit on 2026-12-21).
    const dir = join(__dirname, "../src/email/html");
    for (const name of readdirSync(dir)) {
      expect(readFileSync(join(dir, name), "utf8"), name).not.toMatch(/<#assign\s+\w+\s*>/);
    }
  });

  it("uses only colours of the design tokens", () => {
    const used = (template.match(/#[0-9A-Fa-f]{6}\b/g) ?? []).map((hex) => hex.toUpperCase());
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((hex) => !tokenColours.has(hex))).toEqual([]);
  });

  it("takes its language from the e-mail's locale", () => {
    expect(template).toMatch(/<html lang="\$\{locale\.language\}" dir="ltr">/);
  });
});

const texts = Object.fromEntries(LANGUAGES.map((language) => [language, emailTexts(language)]));
const placeholders = (text: string) =>
  [...new Set([...text.matchAll(/\{\d+\}/g)].map(([found]) => found))].sort();

/**
 * The subject of each e-mail the server sends with this theme. The invitation and the other
 * action e-mails share `executeActionsSubject`: the server takes a subject from the messages by
 * the e-mail's type only (frontend D-19.31).
 */
const SUBJECTS = [
  "emailVerificationSubject",
  "passwordResetSubject",
  "executeActionsSubject",
  "emailUpdateConfirmationSubject",
  "identityProviderLinkSubject",
  "orgInviteSubject",
  "verifiableCredentialOfferSubject",
  "emailTestSubject",
  "eventLoginErrorSubject",
  "eventRemoveTotpSubject",
  "eventUpdatePasswordSubject",
  "eventUpdateTotpSubject",
  "eventUpdateCredentialSubject",
  "eventRemoveCredentialSubject",
  "eventUserDisabledByTemporaryLockoutSubject",
  "eventUserDisabledByPermanentLockoutSubject",
  "accountNotificationSubject",
  "accountDisableNotificationSubject",
  "accountDeleteNotificationSubject",
];

describe("e-mail texts", () => {
  it("are offered in Uzbek, Russian and English", () => {
    expect(readFileSync(join(__dirname, "../src/email/theme.properties"), "utf8")).toMatch(
      /^locales=uz,ru,en$/m,
    );
  });

  describe.each(LANGUAGES)("in %s", (language) => {
    const own = texts[language]!;

    it("have every key of the Uzbek file, in its order, and no other", () => {
      expect([...own.keys()]).toEqual([...texts.uz!.keys()]);
    });

    it("keep the Uzbek text's placeholders", () => {
      for (const [key, text] of own) {
        expect(placeholders(text), key).toEqual(placeholders(texts.uz!.get(key)!));
      }
    });

    it("have a subject for every kind of e-mail, under the product's name", () => {
      for (const key of SUBJECTS) {
        expect(own.get(key), key).toBeTruthy();
        expect(own.get(key), key).not.toMatch(/keycloak/i);
      }
      // The designed e-mails: confirm the address, reset the password, invitation and actions.
      for (const key of SUBJECTS.slice(0, 3)) expect(own.get(key), key).toMatch(/KubeSec\.uz/);
    });

    it("never name the identity server", () => {
      for (const [key, text] of own) expect(text, key).not.toMatch(/keycloak/i);
    });

    it("have no straight apostrophe: MessageFormat would take it for a quote", () => {
      for (const [key, text] of own) expect(text, key).not.toMatch(/'/);
    });
  });

  it("are translated: no subject is left in another language", () => {
    for (const key of SUBJECTS) {
      const [uz, ru, en] = LANGUAGES.map((language) => texts[language]!.get(key)!);
      expect(new Set([uz, ru, en]).size, key).toBe(3);
      expect(ru, key).toMatch(/[а-яё]/i);
      expect(`${uz} ${en}`, key).not.toMatch(/[а-яё]/i);
    }
    for (const language of ["ru", "en"] as const) {
      for (const [key, text] of texts[language]!) {
        expect(text, `${language} ${key}`).not.toMatch(/[ʻʼ]/);
      }
    }
  });
});
