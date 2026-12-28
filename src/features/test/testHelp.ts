export type TestHelpId = "due" | "recentLearned" | "oftenWrong" | "vocabMix" | "potpourri";

export const TEST_HELP_IDS: TestHelpId[] = [
  "due",
  "recentLearned",
  "oftenWrong",
  "vocabMix",
  "potpourri",
];

const STORAGE_PREFIX = "testHelpHidden:";

export function isTestHelpHidden(id: TestHelpId): boolean {
  return localStorage.getItem(STORAGE_PREFIX + id) === "true";
}

export function hideTestHelp(id: TestHelpId): void {
  localStorage.setItem(STORAGE_PREFIX + id, "true");
}

export function showAllTestHelp(): void {
  for (const id of TEST_HELP_IDS) {
    localStorage.removeItem(STORAGE_PREFIX + id);
  }
}
