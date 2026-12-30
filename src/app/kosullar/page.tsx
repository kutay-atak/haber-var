import type { Metadata } from "next";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { getT } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Kullanım koşulları", "Terms of use") };
}

export default async function TermsPage() {
  const t = await getT();
  const items = [
    t(
      "Haber Var ücretsiz, kişisel bir projedir. Olduğu gibi sunulur; kesintisiz çalışacağı ya da hiçbir verinin kaybolmayacağı garanti edilmez.",
      "Haber Var is a free, personal project. It is offered as is, with no guarantee that it will always work or that no data will ever be lost.",
    ),
    t(
      "Yazdıkların ve paylaştıkların senindir. Haber Var bunları grubuna göstermek ve gazeteyi hazırlamak için kullanır.",
      "What you write and share is yours. Haber Var uses it to show it to your group and make the newspaper.",
    ),
    t(
      "Toplumsal görgü kurallarına uymayan içerik ya da hesaplar kaldırılabilir. Grup yöneticileri üyeleri çıkarabilir ve yorumları silebilir.",
      "Content or accounts that go against common decency may be removed. Group admins can remove members and delete comments.",
    ),
    t(
      "Hesabını istediğin zaman profilinden silebilirsin.",
      "You can delete your account on your profile at any time.",
    ),
    t(
      "Koşullar değişirse bu sayfada yayımlanır. Soruların için profilindeki geri bildirim kutusunu kullan.",
      "If the terms change, they are published on this page. For questions, use the feedback box on your profile.",
    ),
  ];

  return (
    <div className="flex-1">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" aria-label="Haber Var">
          <Logo />
        </Link>
        <LanguageSwitcher />
      </header>
      <Container size="sm" className="space-y-6 pb-16">
        <h1 className="text-4xl font-semibold">{t("Kullanım koşulları", "Terms of use")}</h1>
        <ul className="list-disc space-y-3 pl-5 leading-relaxed">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          <Link href="/gizlilik" className="font-bold text-terracotta-deep hover:underline">
            {t("Gizlilik", "Privacy")}
          </Link>
        </p>
      </Container>
    </div>
  );
}
