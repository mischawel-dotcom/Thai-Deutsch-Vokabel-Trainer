import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../../db/db";
import { exportCsv, importCsv } from "./csv";

const HEADER = "thai,german,transliteration,pos,tags,lesson,exampleThai,exampleGerman";

function csvFile(...rows: string[]): File {
  return new File([[HEADER, ...rows].join("\n")], "vocab.csv", { type: "text/csv" });
}

beforeEach(async () => {
  await db.vocab.clear();
  await db.progress.clear();
});

describe("importCsv – Anhängen", () => {
  it("importiert gültige Zeilen und legt Fortschritt an", async () => {
    const result = await importCsv(
      csvFile('น้ำ,Wasser,naam,noun,"A1,Food",1,,', 'ข้าว,Reis,khaao,noun,A1,1,กินข้าว,Reis essen')
    );
    expect(result).toMatchObject({ added: 2, duplicates: 0, replaced: false, invalidRows: 0 });

    const stored = await db.vocab.toArray();
    expect(stored.map((v) => v.german).sort()).toEqual(["Reis", "Wasser"]);
    expect(stored.find((v) => v.thai === "น้ำ")?.tags).toEqual(["A1", "Food"]);
    expect(stored.find((v) => v.thai === "ข้าว")?.exampleGerman).toBe("Reis essen");
    expect(await db.progress.count()).toBe(2);
  });

  it("verwirft Zeilen ohne Thai/Deutsch, ohne gültige Lektion oder ohne A1/A2", async () => {
    const result = await importCsv(
      csvFile(
        ",Wasser,,,A1,1,,",
        "น้ำ,,,,A1,1,,",
        "บ้าน,Haus,,,A1,,,",
        "รถ,Auto,,,A1,1.5,,",
        "แมว,Katze,,,A1,0,,",
        "หมา,Hund,,,Tiere,1,,",
        "ปลา,Fisch,,,A2,2,,"
      )
    );
    expect(result.invalidRows).toBe(6);
    expect(result.added).toBe(1);
  });

  it("überspringt Doppelte in der Datei und bereits vorhandene Karten", async () => {
    await importCsv(csvFile("น้ำ,Wasser,naam,,A1,1,,"));
    const result = await importCsv(
      csvFile("น้ำ,Wasser (neu),NAAM,,A1,1,,", "ข้าว,Reis,khaao,,A1,1,,", "ข้าว,Reis,khaao,,A1,1,,")
    );
    expect(result.added).toBe(1);
    expect(await db.vocab.count()).toBe(2);
    expect((await db.vocab.filter((v) => v.thai === "น้ำ").first())?.german).toBe("Wasser");
  });
});

describe("importCsv – Ersetzen", () => {
  it("behält den Fortschritt bestehender Karten und entfernt nicht mehr enthaltene", async () => {
    await importCsv(csvFile("น้ำ,Wasser,naam,,A1,1,,", "บ้าน,Haus,baan,,A1,1,,"));
    const water = (await db.vocab.filter((v) => v.thai === "น้ำ").first())!;
    const house = (await db.vocab.filter((v) => v.thai === "บ้าน").first())!;
    await db.progress.update(water.id!, { repetitions: 4, intervalDays: 12 });

    const result = await importCsv(
      csvFile("น้ำ,Wasser (Getränk),naam,,A1,2,,", "รถ,Auto,rot,,A2,2,,"),
      { mode: "replace" }
    );

    expect(result).toMatchObject({ replaced: true, preservedProgress: 1, added: 1, removed: 1 });
    expect(await db.vocab.get(water.id!)).toMatchObject({ german: "Wasser (Getränk)", lesson: 2 });
    expect(await db.progress.get(water.id!)).toMatchObject({ repetitions: 4, intervalDays: 12 });
    expect(await db.vocab.get(house.id!)).toBeUndefined();
    expect(await db.progress.get(house.id!)).toBeUndefined();
    expect(await db.vocab.count()).toBe(2);
    expect(await db.progress.count()).toBe(2);
  });

  it("entfernt doppelte Karten in der Datenbank beim Ersetzen", async () => {
    await db.vocab.bulkAdd([
      { thai: "น้ำ", german: "Wasser", transliteration: "naam", createdAt: 0, updatedAt: 0 },
      { thai: "น้ำ", german: "Wasser", transliteration: "Naam", createdAt: 0, updatedAt: 0 },
    ]);
    const result = await importCsv(csvFile("น้ำ,Wasser,naam,,A1,1,,"), { mode: "replace" });
    expect(result.removed).toBe(1);
    expect(await db.vocab.count()).toBe(1);
  });
});

describe("exportCsv", () => {
  it("lässt sich verlustfrei wieder importieren", async () => {
    await importCsv(csvFile('น้ำ,"Wasser, Getränk",naam,noun,"A1,Food",3,ดื่มน้ำ,Wasser trinken'));
    const exported = await exportCsv();
    const text = await exported.text();

    await db.vocab.clear();
    await db.progress.clear();
    const result = await importCsv(new File([text], "export.csv"));

    expect(result.added).toBe(1);
    expect(await db.vocab.toArray()).toEqual([
      expect.objectContaining({
        thai: "น้ำ",
        german: "Wasser, Getränk",
        transliteration: "naam",
        pos: "noun",
        tags: ["A1", "Food"],
        lesson: 3,
        exampleThai: "ดื่มน้ำ",
        exampleGerman: "Wasser trinken",
      }),
    ]);
  });
});
