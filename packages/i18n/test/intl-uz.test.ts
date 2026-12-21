import { describe, expect, it } from "vitest";
import { installUzbekNumbers } from "../src/intl-uz.ts";

describe("installUzbekNumbers", () => {
  const native = Intl.NumberFormat;
  const uzbek = new native("uz-Latn-UZ").format(1234567.5);

  it("writes Uzbek decimal numbers as Node's ICU does, and leaves the rest alone", () => {
    installUzbekNumbers();
    installUzbekNumbers();
    expect(new Intl.NumberFormat("uz").format(1234567.5)).toBe(uzbek);
    expect(Intl.NumberFormat(["uz-Latn-UZ"]).format(1234567.5)).toBe(uzbek);
    expect(new Intl.NumberFormat("uz", { style: "percent" }).format(0.42)).toBe(
      new native("uz", { style: "percent" }).format(0.42),
    );
    expect(new Intl.NumberFormat("en-GB").format(1234.5)).toBe("1,234.5");
    expect(new Intl.NumberFormat("uz")).toBeInstanceOf(Intl.NumberFormat);
    expect(Intl.NumberFormat.supportedLocalesOf(["ru-RU"])).toEqual(["ru-RU"]);
  });
});
