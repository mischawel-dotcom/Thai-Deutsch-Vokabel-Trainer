import { describe, expect, it } from "vitest";
import {
  generateNumber,
  germanWordForNumber,
  MAX_GENERATED_NUMBER,
  thaiTransliterationForNumber,
  thaiWordForNumber,
  toThaiDigits,
} from "./number-generator";

describe("toThaiDigits", () => {
  it("wandelt jede Ziffer in die Thai-Ziffer um", () => {
    expect(toThaiDigits(0)).toBe("๐");
    expect(toThaiDigits(567_890)).toBe("๕๖๗๘๙๐");
    expect(toThaiDigits(MAX_GENERATED_NUMBER)).toBe("๙๙๙๙๙๙๙");
  });

  it("ergibt zurückübersetzt wieder dieselbe Zahl", () => {
    for (const value of [0, 7, 10, 99, 101, 2026, 100_000, 9_999_999]) {
      const back = [...toThaiDigits(value)].map((ch) => "๐๑๒๓๔๕๖๗๘๙".indexOf(ch)).join("");
      expect(Number(back)).toBe(value);
    }
  });
});

describe("thaiWordForNumber", () => {
  it.each([
    [0, "ศูนย์"],
    [1, "หนึ่ง"],
    [10, "สิบ"],
    [11, "สิบเอ็ด"],
    [20, "ยี่สิบ"],
    [21, "ยี่สิบเอ็ด"],
    [35, "สามสิบห้า"],
    [100, "หนึ่งร้อย"],
    [101, "หนึ่งร้อยเอ็ด"],
    [120, "หนึ่งร้อยยี่สิบ"],
    [1_000, "หนึ่งพัน"],
    [20_000, "สองหมื่น"],
    [100_000, "หนึ่งแสน"],
    [1_000_000, "หนึ่งล้าน"],
    [2_500_000, "สองล้านห้าแสน"],
    [9_000_001, "เก้าล้านหนึ่ง"],
  ])("%i → %s", (value, expected) => {
    expect(thaiWordForNumber(value)).toBe(expected);
  });
});

describe("thaiTransliterationForNumber", () => {
  it.each([
    [0, "suun"],
    [5, "haa"],
    [10, "sip"],
    [15, "sip-haa"],
    [21, "ji-sip-et"],
    [100, "nüng-roi"],
    [1_000_000, "nüng-lan"],
  ])("%i → %s", (value, expected) => {
    expect(thaiTransliterationForNumber(value)).toBe(expected);
  });
});

describe("germanWordForNumber", () => {
  it.each([
    [0, "null"],
    [1, "eins"],
    [12, "zwoelf"],
    [21, "einundzwanzig"],
    [30, "dreissig"],
    [99, "neunundneunzig"],
    [100, "einhundert"],
    [101, "einhunderteins"],
    [999, "neunhundertneunundneunzig"],
    [1_000, "eintausend"],
    [1_001, "eintausendeins"],
    [21_000, "einundzwanzigtausend"],
    [1_000_000, "eine Million"],
    [2_000_000, "zwei Millionen"],
    [3_000_021, "drei Millionen einundzwanzig"],
  ])("%i → %s", (value, expected) => {
    expect(germanWordForNumber(value)).toBe(expected);
  });
});

describe("generateNumber", () => {
  it("liefert alle Darstellungen einer Zahl", () => {
    expect(generateNumber(21)).toEqual({
      arabic: 21,
      thaiDigit: "๒๑",
      thaiWord: "ยี่สิบเอ็ด",
      transliteration: "ji-sip-et",
      german: "einundzwanzig",
    });
  });

  it("lehnt Kommazahlen und Zahlen außerhalb von 0 bis 9.999.999 ab", () => {
    expect(() => generateNumber(1.5)).toThrow();
    expect(() => generateNumber(-1)).toThrow();
    expect(() => generateNumber(MAX_GENERATED_NUMBER + 1)).toThrow();
    expect(() => generateNumber(MAX_GENERATED_NUMBER)).not.toThrow();
  });

  it("erzeugt für den ganzen Bereich nichtleere Texte", () => {
    for (let value = 0; value <= MAX_GENERATED_NUMBER; value += 7_777) {
      const generated = generateNumber(value);
      expect(generated.thaiWord).not.toBe("");
      expect(generated.transliteration).not.toBe("");
      expect(generated.german).not.toMatch(/undefined/);
      expect(generated.thaiWord).not.toMatch(/undefined/);
    }
  });
});
