// Dil desteği: Türkçe (varsayılan), İngilizce, Hollandaca ve Fransızca.
// Metinler kodun içinde Türkçe ve İngilizce olarak yan yana durur: t("Türkçe", "English").
// Hollandaca ve Fransızca karşılıklar src/lib/messages/ altındaki tablolardadır; anahtar İngilizce
// metindir. İçinde değişken olan metinlerde anahtar, değişkenlerin {0}, {1}… ile yazıldığı hâlidir:
// t(`${n} yazar`, `${n} contributors`) → "{0} contributors" → "{0} schrijvers".
// Sunucuda getT() (src/lib/i18n-server.ts), tarayıcıda useT() (src/components/i18n.tsx) kullanılır.

export type Locale = "tr" | "en" | "nl" | "fr";

export const LOCALES: readonly Locale[] = ["tr", "en", "nl", "fr"];
export const DEFAULT_LOCALE: Locale = "tr";
export const LOCALE_COOKIE = "hv-locale";

/** Intl biçimlendiricileri için dil etiketi. */
export const INTL_LOCALE: Record<Locale, string> = { tr: "tr-TR", en: "en-GB", nl: "nl-NL", fr: "fr-FR" };

export type T = (tr: string, en: string) => string;

/** İngilizce metin → çevirisi. */
export type Catalog = Record<string, string>;

const TR: T = (tr) => tr;
const EN: T = (_tr, en) => en;

// Tablolar burada tutulur. Sunucu ikisini de yükler (src/lib/messages); tarayıcıya sadece
// seçili dilin tablosu gider (LocaleProvider). Veri değişmez, istekler arasında paylaşılması sorun değil.
const catalogs: Partial<Record<Locale, Catalog>> = {};
const compiled = new Map<Catalog, Lookup>();

export function registerCatalog(locale: Locale, catalog: Catalog) {
  catalogs[locale] = catalog;
}

interface Pattern {
  regex: RegExp;
  template: string;
  /** Aynı metne birden çok kalıp uyarsa en çok sabit harfi olan seçilir. */
  weight: number;
}

interface Lookup {
  catalog: Catalog;
  patterns: Pattern[];
  cache: Map<string, string>;
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function lookupFor(catalog: Catalog): Lookup {
  let lookup = compiled.get(catalog);
  if (lookup) return lookup;
  const patterns: Pattern[] = [];
  for (const [key, template] of Object.entries(catalog)) {
    if (!/\{\d+\}/.test(key)) continue;
    const order: number[] = [];
    const source = key
      .split(/(\{\d+\})/)
      .map((part) => {
        const m = /^\{(\d+)\}$/.exec(part);
        if (!m) return escapeRegex(part);
        order.push(Number(m[1]));
        return "([\\s\\S]+?)";
      })
      .join("");
    patterns.push({
      regex: new RegExp(`^${source}$`),
      // Yakalanan grupları anahtardaki sıraya göre yerleştir.
      template: template.replace(/\{(\d+)\}/g, (_, i) => `\u0000${order.indexOf(Number(i))}\u0000`),
      weight: key.replace(/\{\d+\}/g, "").length,
    });
  }
  patterns.sort((a, b) => b.weight - a.weight);
  lookup = { catalog, patterns, cache: new Map() };
  compiled.set(catalog, lookup);
  return lookup;
}

/** Çeviri: önce birebir, sonra {0} kalıpları; bulunamazsa İngilizcesi. */
export function translate(catalog: Catalog, en: string): string {
  const exact = catalog[en];
  if (exact !== undefined) return exact;
  const lookup = lookupFor(catalog);
  const cached = lookup.cache.get(en);
  if (cached !== undefined) return cached;
  let result = en;
  for (const p of lookup.patterns) {
    const m = p.regex.exec(en);
    if (!m) continue;
    result = p.template.replace(/\u0000(\d+)\u0000/g, (_, i) => m[Number(i) + 1] ?? "");
    break;
  }
  if (lookup.cache.size < 5000) lookup.cache.set(en, result);
  return result;
}

export function translator(locale: Locale, catalog: Catalog | undefined = catalogs[locale]): T {
  if (locale === "tr") return TR;
  if (locale === "en" || !catalog) return EN;
  return (_tr, en) => translate(catalog, en);
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Çerez yoksa tarayıcının dil tercihine bakılır; desteklenmeyen dillerde İngilizce. */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  const first = header.split(",")[0]?.trim().toLowerCase() ?? "";
  if (!first) return DEFAULT_LOCALE;
  const code = first.slice(0, 2);
  return isLocale(code) ? code : "en";
}

/** Tarayıcıda, React dışındaki kodda (ör. fotoğraf/video işleme) sayfanın dili. */
export function documentT(): T {
  const lang = typeof document !== "undefined" ? document.documentElement.lang : DEFAULT_LOCALE;
  return translator(isLocale(lang) ? lang : DEFAULT_LOCALE);
}
