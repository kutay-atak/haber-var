// Uygulama teması: grubun yöneticisi açınca üyeler uygulamayı yılbaşı süsleriyle görür.
// Yeni bir veritabanı sütunu gerekmesin diye ayar grubun groups.default_design JSON'unda
// "appTheme" anahtarında durur. Gazete tasarımı bu anahtarı okumaz (designSchema bilinmeyen
// anahtarları atar); tasarım stüdyosu varsayılanı kaydederken de korunur (toGroupDefault).

export type AppTheme = "newyear";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Grubun varsayılan tasarımında kayıtlı tema; yoksa null. */
export function appThemeOf(defaultDesign: unknown): AppTheme | null {
  return isRecord(defaultDesign) && defaultDesign.appTheme === "newyear" ? "newyear" : null;
}

/** Varsayılan tasarıma temayı yazar ya da (null) siler; diğer ayarlar olduğu gibi kalır. */
export function withAppTheme(defaultDesign: unknown, theme: AppTheme | null): Record<string, unknown> {
  const rest = { ...(isRecord(defaultDesign) ? defaultDesign : {}) };
  delete rest.appTheme;
  return theme ? { ...rest, appTheme: theme } : rest;
}
