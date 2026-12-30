// Açık / karanlık görünüm. Seçim bu cihaza özeldir (çerez); "auto" telefonun ya da bilgisayarın
// ayarına uyar. Renkler globals.css'te; gazete her zaman kendi renklerinde kalır.
export const COLOR_MODES = ["auto", "light", "dark"] as const;
export type ColorMode = (typeof COLOR_MODES)[number];
export const COLOR_MODE_COOKIE = "hv-mode";

export const toColorMode = (value: unknown): ColorMode => COLOR_MODES.find((mode) => mode === value) ?? "auto";
