import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { LocaleProvider } from "@/components/i18n";
import { PwaSetup } from "@/components/pwa/pwa";
import { CATALOGS, getLocale, getT } from "@/lib/i18n-server";
import { COLOR_MODE_COOKIE, toColorMode } from "@/lib/color-mode";
import { INSTALL_PROMPT_SCRIPT } from "@/lib/pwa";
import { caveat, fraunces, nunito } from "./fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
    title: {
      default: t("Haber Var · Dostlarınla ortak gazete", "Haber Var · A shared newspaper with your friends"),
      template: "%s · Haber Var",
    },
    description: t(
      "Arkadaşlarınla aynı soruları yanıtla; yanıtlar her ay bir gazete olarak çıksın.",
      "Answer the same questions with your friends; the answers come out as a newspaper every month.",
    ),
    applicationName: "Haber Var",
    appleWebApp: { title: "Haber Var", capable: true, statusBarStyle: "default" },
  };
}

const colorMode = async () => toColorMode((await cookies()).get(COLOR_MODE_COOKIE)?.value);

export async function generateViewport(): Promise<Viewport> {
  const mode = await colorMode();
  const [light, dark] = ["#fff8f0", "#1a1b26"];
  if (mode !== "auto") return { themeColor: mode === "dark" ? dark : light };
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: light },
      { media: "(prefers-color-scheme: dark)", color: dark },
    ],
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} data-mode={await colorMode()} className={`${fraunces.variable} ${nunito.variable} ${caveat.variable}`}>
      <head>
        {/* Next'in Script bileşeni satır içi betikleri sonraya bırakıyor; bu hemen çalışmalı. */}
        <script dangerouslySetInnerHTML={{ __html: INSTALL_PROMPT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <LocaleProvider locale={locale} catalog={CATALOGS[locale]}>
          {children}
        </LocaleProvider>
        <PwaSetup />
      </body>
    </html>
  );
}
