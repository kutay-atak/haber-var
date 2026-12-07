// Four languages (tr, en, nl, fr): every interface string has a Dutch and a French translation,
// the translator fills in values, and the question pool is complete in every language.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { extractKeys, ROOT } from "./i18n-keys.mjs";
import { demoNewspaper } from "@/lib/demo-newspaper";
import { timeLeft } from "@/lib/format";
import { translate, translator } from "@/lib/i18n";
import { CATALOGS } from "@/lib/messages";
import { statsSentence } from "@/lib/notifications";
import { BANK_TABLES, bankText, localizeQuestion, translateBankQuestion } from "@/lib/question-bank";

const placeholders = (text) => [...text.matchAll(/\{\d+\}/g)].map((m) => m[0]).sort().join();
// French puts a non-breaking space before ? ! : ; and inside « ».
const badFrenchSpacing = / [?!:;»]|« /;

describe("interface translations", () => {
  const { keys, problems } = extractKeys();

  test("every t() call in the code can be translated", () => {
    assert.deepEqual(problems, []);
    assert.ok(keys.size > 500, `only ${keys.size} strings found`);
  });

  for (const [locale, catalog] of Object.entries(CATALOGS)) {
    test(`${locale}: every string has a translation`, () => {
      const missing = [...keys].filter(([en]) => !Object.hasOwn(catalog, en)).map(([en, { where }]) => `${where}: ${en}`);
      assert.deepEqual(missing, []);
    });

    test(`${locale}: no translations for strings the code no longer uses`, () => {
      assert.deepEqual(Object.keys(catalog).filter((en) => !keys.has(en)), []);
    });

    test(`${locale}: every translation keeps the same values`, () => {
      const wrong = Object.entries(catalog).filter(([en, text]) => placeholders(en) !== placeholders(text));
      assert.deepEqual(wrong, []);
    });
  }

  test("French spacing", () => {
    assert.deepEqual(Object.values(CATALOGS.fr).filter((text) => badFrenchSpacing.test(text)), []);
  });
});

describe("translator", () => {
  test("Turkish and English come straight from the call", () => {
    assert.equal(translator("tr")("Gizlilik", "Privacy"), "Gizlilik");
    assert.equal(translator("en")("Gizlilik", "Privacy"), "Privacy");
  });

  test("Dutch and French, with and without values", () => {
    assert.equal(translator("nl")("Giriş yap", "Log in"), "Inloggen");
    assert.equal(translator("fr")("Gizlilik", "Privacy"), "Confidentialité");
    assert.equal(translator("nl")("3 yazar", "3 contributors"), "3 schrijvers");
  });

  test("values can change places and the most specific pattern wins", () => {
    const catalog = {
      "{0} reacted {1} to your answer": "{1} van {0}",
      "{0} and {1}": "{0} en {1}",
      "{0}, {1} and {2} others": "{0}, {1} en {2} anderen",
    };
    assert.equal(translate(catalog, "Ayşe reacted 👏 to your answer"), "👏 van Ayşe");
    assert.equal(translate(catalog, "Ayşe, Can and 3 others"), "Ayşe, Can en 3 anderen");
    assert.equal(translate(catalog, "Ayşe and Can"), "Ayşe en Can");
  });

  test("a string without a translation stays in English", () => {
    assert.equal(translate(CATALOGS.nl, "Something brand new"), "Something brand new");
  });
});

/** Pool rows as the migrations insert them: { category, question, option } sets of Turkish texts. */
function poolFromMigrations() {
  const dir = path.join(ROOT, "supabase/migrations");
  const pool = { category: new Set(), question: new Set(), option: new Set() };
  const unquote = (s) => s.replaceAll("''", "'");
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".sql"))) {
    let inPoolInsert = false;
    for (const line of fs.readFileSync(path.join(dir, file), "utf8").split("\n")) {
      if (/insert into public\.question_bank\b/.test(line)) inPoolInsert = true;
      if (!inPoolInsert) continue;
      const row = line.match(/^\s*\('((?:[^']|'')*)',\s*'((?:[^']|'')*)'(.*)\)[,;]?\s*$/);
      if (row) {
        pool.category.add(unquote(row[1]));
        pool.question.add(unquote(row[2]));
        const options = row[3].match(/'(\[.*\])'/);
        // Options that are only numbers ("1", "2") need no translation.
        for (const option of options ? JSON.parse(unquote(options[1])) : []) if (/\p{L}/u.test(option)) pool.option.add(option);
      }
      if (line.trim().endsWith(";")) inPoolInsert = false;
    }
  }
  return pool;
}

describe("question pool", () => {
  const pool = poolFromMigrations();
  const KINDS = ["category", "question", "option"];

  test("the migrations are read", () => {
    assert.equal(pool.category.size, 11);
    assert.ok(pool.question.size >= 140, `${pool.question.size} questions`);
    assert.ok(pool.option.size >= 30, `${pool.option.size} options`);
  });

  for (const [locale, tables] of Object.entries(BANK_TABLES)) {
    for (const kind of KINDS) {
      test(`${locale}: every pool ${kind} is translated, and nothing else`, () => {
        assert.deepEqual([...pool[kind]].filter((tr) => !Object.hasOwn(tables[kind], tr)), []);
        assert.deepEqual(Object.keys(tables[kind]).filter((tr) => !pool[kind].has(tr)), []);
      });
    }
  }

  test("a text in any language leads back to a single pool entry", () => {
    for (const kind of KINDS) {
      const seen = new Map();
      for (const tables of Object.values(BANK_TABLES)) {
        for (const [tr, translated] of Object.entries(tables[kind])) {
          for (const text of [tr, translated]) {
            const earlier = seen.get(text);
            assert.ok(earlier === undefined || earlier === tr, `${kind} "${text}" is used for "${earlier}" and "${tr}"`);
            seen.set(text, tr);
          }
        }
      }
    }
  });

  test("pool questions move between all four languages", () => {
    const LOCALES = ["tr", "en", "nl", "fr"];
    const textIn = (tr, locale) => (locale === "tr" ? tr : BANK_TABLES[locale].question[tr]);
    for (const tr of pool.question) {
      for (const from of LOCALES) {
        for (const to of LOCALES) assert.equal(bankText("question", textIn(tr, from), to), textIn(tr, to));
      }
    }
  });

  test("French spacing", () => {
    const texts = KINDS.flatMap((kind) => Object.values(BANK_TABLES.fr[kind]));
    assert.deepEqual(texts.filter((text) => badFrenchSpacing.test(text)), []);
  });

  test("the question picker shows the pool in the admin's language", () => {
    const q = translateBankQuestion({ text: "Kahve mi, çay mı?", category: "Anket", options: ["Kahve", "Çay"] }, "nl");
    assert.deepEqual(q, { text: "Koffie of thee?", category: "Peilingen", options: ["Koffie", "Thee"] });
  });

  test("an issue's pool question is shown in the reader's language, options included", () => {
    const poll = { question_text: "Coffee or tea?", options: ["Coffee", "Tea", "Both", "Neither"] };
    assert.deepEqual(localizeQuestion(poll, "question_text", "fr"), {
      question_text: "Café ou thé ?",
      options: ["Café", "Thé", "Les deux", "Aucun des deux"],
    });
    assert.deepEqual(localizeQuestion({ text: "Wie is altijd te laat?", options: null }, "text", "tr"), {
      text: "Kim en çok geç kalır?",
      options: null,
    });
  });

  test("the group's own questions stay as written, even with pool options", () => {
    const own = { question_text: "Kahve mi, rakı mı?", options: ["Kahve", "Rakı"] };
    assert.equal(localizeQuestion(own, "question_text", "en"), own);
  });
});

describe("dates, durations and email sentences", () => {
  const now = Date.parse("2026-12-01T00:00:00Z");
  const after = (ms) => new Date(now + ms).toISOString();
  const HOUR = 3_600_000;

  test("time left", () => {
    assert.equal(timeLeft(after(51 * HOUR), now, "tr"), "2 gün 3 saat");
    assert.equal(timeLeft(after(51 * HOUR), now, "en"), "2 days 3 hours");
    assert.equal(timeLeft(after(51 * HOUR), now, "nl"), "2 dagen 3 uur");
    assert.equal(timeLeft(after(25 * HOUR), now, "fr"), "1 jour 1 heure");
    assert.equal(timeLeft(after(5 * 60_000), now, "nl"), "5 minuten");
  });

  test("who took part in the newspaper", () => {
    const stats = { writers: 4, answers: 15, photos: 6, videos: 1, audios: 0, votes: 9 };
    assert.equal(statsSentence(stats, "tr"), "4 arkadaş katıldı: 15 yanıt, 6 fotoğraf, 1 video ve 9 oy.");
    assert.equal(statsSentence(stats, "en"), "4 friends took part: 15 answers, 6 photos, 1 video and 9 votes.");
    assert.equal(statsSentence(stats, "nl"), "4 vrienden deden mee: 15 antwoorden, 6 foto's, 1 video en 9 stemmen.");
    assert.equal(
      statsSentence({ writers: 1, answers: 1, photos: 0, videos: 0, audios: 0, votes: 0 }, "fr"),
      "1 ami a participé : 1 réponse.",
    );
  });
});

describe("demo newspaper", () => {
  const turkish = demoNewspaper("tr");
  for (const locale of ["en", "nl", "fr"]) {
    test(`${locale}: questions, answers and poll options are translated, names are not`, () => {
      const demo = demoNewspaper(locale);
      assert.notEqual(demo.groupName, turkish.groupName);
      demo.questions.forEach((q, i) => {
        const original = turkish.questions[i];
        assert.notEqual(q.text, original.text);
        q.answers.forEach((a, j) => assert.notEqual(a.body, original.answers[j].body));
        if (q.vote?.kind === "poll") q.vote.options.forEach((o, j) => assert.notEqual(o.label, original.vote.options[j].label));
        if (q.vote?.kind === "who") assert.deepEqual(q.vote, original.vote);
      });
    });
  }
});
