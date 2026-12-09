import { AppFooter, AppHeader } from "@/components/app-header";
import { Snowfall } from "@/components/new-year";
import { PushSync } from "@/components/pwa/pwa";
import { getMyProfile, requireUser } from "@/lib/auth";
import { getMyAppTheme } from "@/lib/data/groups";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const [profile, theme] = await Promise.all([getMyProfile(), getMyAppTheme()]);
  const newYear = theme === "newyear";
  return (
    <>
      <AppHeader profile={profile} newYear={newYear} />
      <div className="flex-1">{children}</div>
      <AppFooter />
      <PushSync userId={user.id} />
      {newYear ? <Snowfall /> : null}
    </>
  );
}
