// Hazır soru havuzunun dilleri. Havuz satırları Türkçedir; diğer diller Türkçe metinle eşlenir
// (question-bank-en/nl/fr.ts). Sayıya kopyalanan bir havuz sorusu hangi dilde kaydedilmiş olursa
// olsun okuyanın dilinde gösterilir; grubun kendi soruları ve değiştirilmiş metinler olduğu gibi kalır.
import type { Locale } from "@/lib/i18n";
import { CATEGORY_EN, OPTION_EN, QUESTION_EN } from "@/lib/question-bank-en";
import { CATEGORY_FR, OPTION_FR, QUESTION_FR } from "@/lib/question-bank-fr";
import { CATEGORY_NL, OPTION_NL, QUESTION_NL } from "@/lib/question-bank-nl";

export type BankTextKind = "category" | "question" | "option";
type Tables = Record<BankTextKind, Record<string, string>>;

export const BANK_TABLES: Record<Exclude<Locale, "tr">, Tables> = {
  en: { category: CATEGORY_EN, question: QUESTION_EN, option: OPTION_EN },
  nl: { category: CATEGORY_NL, question: QUESTION_NL, option: OPTION_NL },
  fr: { category: CATEGORY_FR, question: QUESTION_FR, option: OPTION_FR },
};

const toTurkish: Partial<Record<BankTextKind, Map<string, string>>> = {};

/** Herhangi bir dildeki havuz metninin Türkçe aslı; havuzda yoksa undefined. */
function turkishOf(kind: BankTextKind, text: string): string | undefined {
  let index = toTurkish[kind];
  if (!index) {
    index = new Map();
    for (const tables of Object.values(BANK_TABLES)) {
      for (const [tr, translated] of Object.entries(tables[kind])) {
        index.set(tr, tr);
        index.set(translated, tr);
      }
    }
    toTurkish[kind] = index;
  }
  return index.get(text);
}

/** Havuz metnini istenen dile çevirir; havuzda olmayan metin aynen döner. */
export function bankText(kind: BankTextKind, text: string, locale: Locale): string {
  const tr = turkishOf(kind, text);
  if (tr === undefined) return text;
  return locale === "tr" ? tr : (BANK_TABLES[locale][kind][tr] ?? text);
}

/** Havuzdaki bir soruyu (metin, kategori, seçenekler) istenen dile çevirir. */
export function translateBankQuestion<Q extends { text: string; category?: string; options: string[] | null }>(
  q: Q,
  locale: Locale,
): Q {
  return {
    ...q,
    text: bankText("question", q.text, locale),
    ...(q.category !== undefined ? { category: bankText("category", q.category, locale) } : {}),
    options: q.options ? q.options.map((o) => bankText("option", o, locale)) : null,
  };
}

/**
 * Bir sayıdaki ya da sıradaki soru: metni havuzdaki bir soruyla aynıysa seçenekleriyle birlikte
 * okuyanın dilinde gösterilir. Oylar seçeneğin sırasıyla tutulduğu için çeviri sonuçları bozmaz.
 */
export function localizeQuestion<Q extends { options: string[] | null }>(q: Q, field: keyof Q & string, locale: Locale): Q {
  const text = q[field];
  if (typeof text !== "string" || turkishOf("question", text) === undefined) return q;
  return {
    ...q,
    [field]: bankText("question", text, locale),
    options: q.options ? q.options.map((o) => bankText("option", o, locale)) : null,
  };
}
