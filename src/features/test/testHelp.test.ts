import { beforeEach, describe, expect, it } from "vitest";
import { hideTestHelp, isTestHelpHidden, showAllTestHelp } from "./testHelp";

const storage = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => void storage.set(key, String(value)),
  removeItem: (key) => void storage.delete(key),
  clear: () => storage.clear(),
  key: (index) => Array.from(storage.keys())[index] ?? null,
  get length() {
    return storage.size;
  },
};

describe("testHelp", () => {
  beforeEach(() => storage.clear());

  it("zeigt Erklärkarten standardmäßig an", () => {
    expect(isTestHelpHidden("vocabMix")).toBe(false);
  });

  it("blendet nur den gewählten Test aus", () => {
    hideTestHelp("vocabMix");
    expect(isTestHelpHidden("vocabMix")).toBe(true);
    expect(isTestHelpHidden("oftenWrong")).toBe(false);
  });

  it("holt alle ausgeblendeten Erklärkarten zurück", () => {
    hideTestHelp("vocabMix");
    hideTestHelp("due");
    showAllTestHelp();
    expect(isTestHelpHidden("vocabMix")).toBe(false);
    expect(isTestHelpHidden("due")).toBe(false);
  });
});
