import { LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { SignOutForm } from "@/components/pwa/sign-out-form";
import { Avatar } from "@/components/ui/avatar";
import { ThemeGarland } from "@/components/app-theme";
import { Logo } from "@/components/ui/logo";
import type { AppTheme } from "@/lib/theme";
import type { Profile } from "@/lib/types";
import { getT } from "@/lib/i18n-server";
import { LanguageSwitcher } from "@/components/language-switcher";

/** theme: gruplarından birinde uygulama teması seçili; logoda aksesuar, altta süsleme. */
export async function AppHeader({ profile, theme = null }: { profile: Profile | null; theme?: AppTheme | null }) {
  const t = await getT();
  const name = profile?.display_name ?? t("Ben", "Me");
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line/70 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <Link href="/gruplar" aria-label={t("Gruplarım", "My groups")}>
          <Logo theme={theme} />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-3">
          <Link
            href="/gruplar"
            className="hidden rounded-full px-4 py-2 text-sm font-bold text-ink-soft transition hover:bg-sand hover:text-ink sm:inline-block"
          >
            {t("Gruplarım", "My groups")}
          </Link>
          <LanguageSwitcher />
          <details className="group relative">
            <summary
              className="flex cursor-pointer list-none items-center gap-2 rounded-full p-1 transition hover:bg-sand sm:pr-3 [&::-webkit-details-marker]:hidden"
              aria-label={t("Hesap menüsü", "Account menu")}
            >
              <Avatar name={name} src={profile?.avatar_url} size="sm" />
              {/* Telefonda dil düğmelerine yer kalsın diye ad gizli; avatar menüyü açar. */}
              <span className="hidden max-w-32 truncate text-sm font-bold sm:inline">{name}</span>
            </summary>
            <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-line bg-paper p-1.5 shadow-lift">
              <Link
                href="/profil"
                className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-sand"
              >
                <UserRound className="size-4" aria-hidden="true" />
                {t("Profilim", "My profile")}
              </Link>
              <SignOutForm>
                <button
                  type="submit"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-danger-ink hover:bg-danger-soft"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  {t("Çıkış yap", "Log out")}
                </button>
              </SignOutForm>
            </div>
          </details>
        </nav>
      </div>
      {theme ? <ThemeGarland theme={theme} /> : null}
    </header>
  );
}

export async function AppFooter() {
  const t = await getT();
  return (
    <footer className="no-print mt-16 border-t border-line/70 px-4 py-8 text-center text-sm text-ink-soft">
      <span className="font-hand text-xl text-ink">Haber Var</span> · {t("uzaktaki dostlar için", "for friends far away")} ·{" "}
      <Link href="/gizlilik" className="underline underline-offset-2 hover:text-ink">
        {t("Gizlilik", "Privacy")}
      </Link>{" "}
      ·{" "}
      <Link href="/kosullar" className="underline underline-offset-2 hover:text-ink">
        {t("Kullanım koşulları", "Terms of use")}
      </Link>
    </footer>
  );
}
