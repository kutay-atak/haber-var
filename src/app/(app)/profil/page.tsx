import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AccountActions } from "@/components/account-actions";
import { AvatarEditor } from "@/components/avatar-editor";
import { ColorModeSwitcher } from "@/components/color-mode-switcher";
import { FeedbackButton } from "@/components/feedback-button";
import { ProfileForm } from "@/components/profile-form";
import { AppSettings } from "@/components/pwa/app-settings";
import { SignOutForm } from "@/components/pwa/sign-out-form";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { SubmitButton } from "@/components/ui/submit-button";
import { getMyProfile, requireUser } from "@/lib/auth";
import { COLOR_MODE_COOKIE, toColorMode } from "@/lib/color-mode";
import { getT } from "@/lib/i18n-server";
import { vapidPublicKey } from "@/lib/push";
import { createAdminClient } from "@/lib/supabase/admin";
import { LanguageSwitcher } from "@/components/language-switcher";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Profilim", "My profile") };
}

export default async function ProfilePage() {
  const user = await requireUser("/profil");
  const [profile, vapidKey] = await Promise.all([getMyProfile(), vapidPublicKey(createAdminClient())]);
  if (!profile) notFound();
  const t = await getT();
  const mode = toColorMode((await cookies()).get(COLOR_MODE_COOKIE)?.value);

  return (
    <Container size="sm" className="space-y-6">
      <AvatarEditor name={profile.display_name} src={profile.avatar_url} />
      <Card>
        <ProfileForm profile={profile} email={user.email} />
      </Card>
      <Card id="uygulama">
        <AppSettings vapidKey={vapidKey} emailOptIn={profile.email_opt_in} emailOff={profile.email_off} />
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold">{t("Dil", "Language")}</p>
          <p className="text-sm text-ink-soft">{t("Arayüz ve e-postalar bu dilde olur.", "The app and your emails will use this language.")}</p>
        </div>
        <LanguageSwitcher />
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold">{t("Görünüm", "Appearance")}</p>
          <p className="text-sm text-ink-soft">{t("Bu cihaz için. Gazeteler kendi renginde kalır.", "For this device. Newspapers keep their own colors.")}</p>
        </div>
        <ColorModeSwitcher initial={mode} />
      </Card>
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold">{t("Geri bildirim", "Feedback")}</p>
          <p className="text-sm text-ink-soft">{t("Önerini ya da gördüğün hatayı yaz.", "Share a suggestion or report a bug.")}</p>
        </div>
        <FeedbackButton />
      </Card>
      {user.email ? (
        <Card>
          <AccountActions email={user.email} />
        </Card>
      ) : null}
      <SignOutForm>
        <SubmitButton variant="ghost" className="-ml-3 text-danger-ink">
          <LogOut className="size-4" aria-hidden="true" /> {t("Çıkış yap", "Log out")}
        </SubmitButton>
      </SignOutForm>
    </Container>
  );
}
