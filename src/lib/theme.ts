// Uygulama teması: grubu kuran kişi grup ayarlarından bir tema seçince grubun üyeleri uygulamayı o
// temanın renkleri ve süsleriyle görür (bkz. components/app-theme.tsx ve globals.css).
// Yeni bir veritabanı sütunu gerekmesin diye ayar grubun groups.default_design JSON'unda
// "appTheme" anahtarında durur. Gazete tasarımı bu anahtarı okumaz (designSchema bilinmeyen
// anahtarları atar); tasarım stüdyosu varsayılanı kaydederken de korunur (toGroupDefault).

export const APP_THEMES = ["newyear", "valentine", "celebration", "halloween"] as const;

export type AppTheme = (typeof APP_THEMES)[number];

export const isAppTheme = (value: unknown): value is AppTheme =>
  typeof value === "string" && (APP_THEMES as readonly string[]).includes(value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Grubun varsayılan tasarımında kayıtlı tema; yoksa (ya da tanınmıyorsa) null. */
export function appThemeOf(defaultDesign: unknown): AppTheme | null {
  return isRecord(defaultDesign) && isAppTheme(defaultDesign.appTheme) ? defaultDesign.appTheme : null;
}

/** Varsayılan tasarıma temayı yazar ya da (null) siler; diğer ayarlar olduğu gibi kalır. */
export function withAppTheme(defaultDesign: unknown, theme: AppTheme | null): Record<string, unknown> {
  const rest = { ...(isRecord(defaultDesign) ? defaultDesign : {}) };
  delete rest.appTheme;
  return theme ? { ...rest, appTheme: theme } : rest;
}
