// js-yaml ships no types; the tests only read files with it.
declare module "js-yaml" {
  export function load(text: string): unknown;
  export function dump(value: unknown, options?: Record<string, unknown>): string;
}
