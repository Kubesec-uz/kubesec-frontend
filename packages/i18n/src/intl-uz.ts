/**
 * Uzbek numbers inside messages (frontend D-19.3). next-intl formats `{n, number}`, `{n}` and
 * `#` with `Intl.NumberFormat("uz")`, and a browser may have no Uzbek data: Chromium 160 writes
 * "1.5" where Node writes "1,5", so a client component broke hydration. This installs a
 * NumberFormat that writes Uzbek decimal numbers with Russian's tag, whose symbols are the same
 * (format.ts; its tests compare them with Node's ICU). Other styles and languages are untouched.
 * Install it on the server and in the browser alike, before the first render.
 */
const INSTALLED = Symbol.for("kubesec.i18n.uzbekNumbers");

type NumberFormatConstructor = typeof Intl.NumberFormat;

const isUzbek = (locales: unknown) => {
  const first = Array.isArray(locales) ? locales[0] : locales;
  return typeof first === "string" && /^uz(-|$)/i.test(first);
};

export function installUzbekNumbers(): void {
  const intl = Intl as typeof Intl & { [INSTALLED]?: true };
  if (intl[INSTALLED]) return;
  const Native: NumberFormatConstructor = Intl.NumberFormat;
  const UzbekNumberFormat = function (
    locales?: string | string[],
    options?: Intl.NumberFormatOptions,
  ) {
    const decimal = !options?.style || options.style === "decimal";
    return new Native(isUzbek(locales) && decimal ? "ru-RU" : locales, options);
  } as unknown as NumberFormatConstructor;
  Object.defineProperty(UzbekNumberFormat, "prototype", { value: Native.prototype });
  UzbekNumberFormat.supportedLocalesOf = Native.supportedLocalesOf.bind(Native);
  Object.defineProperty(Intl, "NumberFormat", {
    value: UzbekNumberFormat,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(intl, INSTALLED, { value: true });
}
