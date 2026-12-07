"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, registerCatalog, translator, type Catalog, type Locale, type T } from "@/lib/i18n";

const LocaleContext = createContext<{ locale: Locale; catalog?: Catalog }>({ locale: DEFAULT_LOCALE });

/**
 * Sunucu seçili dili ve (Hollandaca/Fransızcaysa) o dilin tablosunu verir; diğer dillerin
 * tabloları tarayıcıya hiç gelmez.
 */
export function LocaleProvider({ locale, catalog, children }: { locale: Locale; catalog?: Catalog; children: ReactNode }) {
  // React dışındaki tarayıcı kodu (documentT) da aynı tabloyu kullansın.
  if (catalog) registerCatalog(locale, catalog);
  return <LocaleContext.Provider value={{ locale, catalog }}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext).locale;
}

export function useT(): T {
  const { locale, catalog } = useContext(LocaleContext);
  return translator(locale, catalog);
}
