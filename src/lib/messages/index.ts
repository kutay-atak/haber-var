// Hollandaca ve Fransızca arayüz metinleri. Sunucuda bu dosya bir kez yüklenince tablolar
// translator()'a kaydedilir; e-posta ve bildirim kodu da bunu içeri aktarır.
// Tablolar tests/unit/i18n.test.mjs ile denetlenir: koddaki her İngilizce metnin karşılığı olmalı.
import { registerCatalog, type Catalog, type Locale } from "@/lib/i18n";
import { FR } from "./fr";
import { NL } from "./nl";

export const CATALOGS: Partial<Record<Locale, Catalog>> = { nl: NL, fr: FR };

registerCatalog("nl", NL);
registerCatalog("fr", FR);
