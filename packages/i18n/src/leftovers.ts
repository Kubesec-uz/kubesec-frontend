/**
 * Finds Uzbek text in a page that should be Russian or English. Only the platform's own words
 * count: user content (course titles, lab texts, names) is in Uzbek until phase 2 translates it,
 * and is marked with its own `lang` (see `collectPageText`).
 */

/** oʻ, gʻ and the tutuq belgisi in any spelling; an English possessive or contraction is not. */
const APOSTROPHE_WORD = /\b\p{L}*[oOgG][ʻ‘'’`](?![sStTdD]\b|ll\b|re\b|ve\b)\p{L}+/gu;
const UZBEK_LETTERS = /[ʻʼ]/u;
/** Frequent Uzbek words without an apostrophe that are not English or Russian words. */
const UZBEK_WORDS = new Set([
  "uchun",
  "bilan",
  "emas",
  "yoki",
  "kerak",
  "qiling",
  "qilish",
  "boshlash",
  "saqlash",
  "topilmadi",
  "yuklanmoqda",
  "hozircha",
  "barcha",
  "sahifa",
  "kirish",
  "chiqish",
  "sozlamalar",
  "darslar",
  "kurslar",
  "keyingi",
  "oldingi",
]);

/** The Uzbek fragments of `text`: words with oʻ/gʻ/ʼ and frequent Uzbek words. */
export function findUzbekLeftovers(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(APOSTROPHE_WORD)) found.add(match[0]);
  for (const word of text.split(/[^\p{L}ʻʼ'’‘`]+/u)) {
    if (!word) continue;
    if (UZBEK_LETTERS.test(word) || UZBEK_WORDS.has(word.toLowerCase())) found.add(word);
  }
  return [...found];
}

/**
 * Runs in the browser (Playwright's `page.evaluate`): the visible text of the page, without
 * scripts, styles, code, and anything inside an element whose `lang` differs from the page's
 * (user content in its own language, marked as WCAG 3.1.2 asks) or marked `data-i18n-skip`.
 */
export function collectPageText(): string {
  const pageLang = document.documentElement.lang;
  const skip = (element: Element) =>
    ["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "KBD", "SAMP", "TEMPLATE"].includes(
      element.tagName,
    ) ||
    element.hasAttribute("data-i18n-skip") ||
    (element.hasAttribute("lang") && element.getAttribute("lang") !== pageLang);
  const out: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out.push(node.textContent ?? "");
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || skip(node as Element)) return;
    const element = node as Element;
    for (const attribute of ["aria-label", "title", "placeholder", "alt"]) {
      const value = element.getAttribute(attribute);
      if (value) out.push(value);
    }
    for (const child of element.childNodes) walk(child);
  };
  walk(document.body);
  return out.join(" ");
}
