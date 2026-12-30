"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/actions/auth";
import { deleteAccount } from "@/lib/account";
import { requireUser } from "@/lib/auth";
import { genericError } from "@/lib/errors";
import { getT } from "@/lib/i18n-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Bütün cihazlardaki oturumları kapatır ve telefon bildirimlerini durdurur. */
export async function signOutEverywhere(): Promise<FormState> {
  const user = await requireUser();
  const supabase = await createClient();
  // Kaybolan telefona bildirim de gitmesin.
  await supabase.from("push_subscriptions").delete().eq("user_id", user.id);
  const { error } = await supabase.auth.signOut({ scope: "global" });
  if (error) return { error: genericError(await getT()) };
  redirect("/giris");
}

/** Hesabı kalıcı olarak siler; onay için kişi kendi e-posta adresini yazar. */
export async function deleteMyAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const t = await getT();
  const typed = String(formData.get("confirm") ?? "").trim().toLowerCase();
  if (!user.email || typed !== user.email.toLowerCase()) {
    return { error: t("Onaylamak için e-posta adresini aynen yaz.", "Type your email address exactly to confirm.") };
  }

  const admin = createAdminClient();
  try {
    const { orphaned } = await deleteAccount(admin, user.id);
    if (orphaned.length) {
      const { data } = await admin.from("groups").select("name").in("id", orphaned);
      const names = (data ?? []).map((g) => g.name as string).join(", ");
      return {
        error: t(
          `Şu grupların tek yöneticisisin: ${names}. Önce başka birini yönetici yap.`,
          `You're the only admin of: ${names}. Make someone else an admin first.`,
        ),
      };
    }
  } catch (error) {
    console.error("[hesap] silinemedi", user.id, error);
    return { error: genericError(t) };
  }
  // Oturum artık geçersiz; bu cihazdaki çerezleri temizle.
  await (await createClient()).auth.signOut({ scope: "local" }).catch(() => {});
  redirect("/");
}
