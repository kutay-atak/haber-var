import { AppFooter, AppHeader } from "@/components/app-header";
import { ThemeEffects } from "@/components/app-theme";
import { PushSync } from "@/components/pwa/pwa";
import { getMyProfile, requireUser } from "@/lib/auth";
import { getMyAppTheme } from "@/lib/data/groups";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const [profile, theme] = await Promise.all([getMyProfile(), getMyAppTheme()]);
  return (
    <>
      <AppHeader profile={profile} theme={theme} />
      <div className="flex-1">{children}</div>
      <AppFooter />
      <PushSync userId={user.id} />
      {theme ? <ThemeEffects theme={theme} /> : null}
    </>
  );
}
