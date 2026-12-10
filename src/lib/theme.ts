// Uygulama teması: grubun üyeleri uygulamayı bir temanın renkleri ve süsleriyle görür (bkz.
// components/app-theme.tsx ve globals.css). Grubu kuran kişi grup ayarlarından seçer:
//  • Otomatik (varsayılan): tema tarihi yaklaşınca kendiliğinden açılır, geçince kapanır.
//  • Yok: tarih ne olursa olsun tema yok.
//  • Bir tema: tarih ne olursa olsun o tema.
// Yeni bir veritabanı sütunu gerekmesin diye seçim grubun groups.default_design JSON'unda
// "appTheme" anahtarında durur; otomatikte anahtar hiç yoktur. Gazete tasarımı bu anahtarı okumaz
// (designSchema bilinmeyen anahtarları atar); tasarım stüdyosu varsayılanı kaydederken de korunur
// (toGroupDefault).
import { APP_TIME_ZONE } from "@/lib/format";

export const APP_THEMES = ["newyear", "valentine", "celebration", "halloween"] as const;

export type AppTheme = (typeof APP_THEMES)[number];

export const isAppTheme = (value: unknown): value is AppTheme =>
  typeof value === "string" && (APP_THEMES as readonly string[]).includes(value);

/** Ayardaki seçim: tarihe göre otomatik, hiç tema yok ya da hep aynı tema. */
export type ThemeChoice = "auto" | "none" | AppTheme;

export const isThemeChoice = (value: unknown): value is ThemeChoice =>
  value === "auto" || value === "none" || isAppTheme(value);

/** Kayıtlı değerden seçim; boş ya da tanınmayan değer otomatik sayılır. */
export const toThemeChoice = (value: unknown): ThemeChoice => (value === "none" || isAppTheme(value) ? value : "auto");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Grubun varsayılan tasarımında kayıtlı seçim. */
export function themeChoiceOf(defaultDesign: unknown): ThemeChoice {
  return toThemeChoice(isRecord(defaultDesign) ? defaultDesign.appTheme : undefined);
}

/** Varsayılan tasarıma seçimi yazar (otomatikte anahtarı siler); diğer ayarlar olduğu gibi kalır. */
export function withThemeChoice(defaultDesign: unknown, choice: ThemeChoice): Record<string, unknown> {
  const rest = { ...(isRecord(defaultDesign) ? defaultDesign : {}) };
  delete rest.appTheme;
  return choice === "auto" ? rest : { ...rest, appTheme: choice };
}

// ── Otomatik: tarihe göre tema ───────────────────────────────────────────────

const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

/** Türkiye saatine göre takvim günü; geçersiz tarihte null. */
function calendarDay(at: Date | number | string): { y: number; m: number; d: number } | null {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return null;
  const parts = dayFormat.formatToParts(date);
  const part = (type: "year" | "month" | "day") => Number(parts.find((p) => p.type === type)?.value);
  return { y: part("year"), m: part("month"), d: part("day") };
}

const dayNumber = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / 86_400_000;

/**
 * O gün kendiliğinden açılan tema. Grubun kuruluş yıl dönümü (bir gün önce ve sonrasıyla; kurulduğu
 * yıl sayılmaz) Kutlama'dır ve bayramlardan önce gelir. Bayramlar: Yılbaşı 1 Aralık–3 Ocak,
 * Sevgililer Günü 7–15 Şubat, Cadılar Bayramı 24 Ekim–1 Kasım. Ayarlardaki açıklama da bu tarihleri
 * yazar; değişirse orayı da güncelle.
 */
export function seasonalTheme(now: Date | number, groupCreatedAt?: string | null): AppTheme | null {
  const today = calendarDay(now);
  if (!today) return null;
  const created = groupCreatedAt ? calendarDay(groupCreatedAt) : null;
  if (created) {
    const todayNumber = dayNumber(today.y, today.m, today.d);
    const anniversary = [today.y - 1, today.y, today.y + 1].some(
      (year) => year > created.y && Math.abs(dayNumber(year, created.m, created.d) - todayNumber) <= 1,
    );
    if (anniversary) return "celebration";
  }
  const md = today.m * 100 + today.d;
  if (md >= 1201 || md <= 103) return "newyear";
  if (md >= 207 && md <= 215) return "valentine";
  if (md >= 1024 && md <= 1101) return "halloween";
  return null;
}

/** Seçime ve tarihe göre şu an görünen tema. */
export function effectiveTheme(choice: ThemeChoice, now: Date | number, groupCreatedAt?: string | null): AppTheme | null {
  if (choice === "none") return null;
  return choice === "auto" ? seasonalTheme(now, groupCreatedAt) : choice;
}
