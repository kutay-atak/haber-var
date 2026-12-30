"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/actions/auth";
import { requireUser } from "@/lib/auth";
import { EMAIL_KINDS, type EmailKind } from "@/lib/email/kinds";
import { dbErrorMessage } from "@/lib/errors";
import { getT } from "@/lib/i18n-server";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const t = await getT();
  const parsed = z
    .object({
      displayName: z
        .string()
        .trim()
        .min(1, { error: t("Adın boş olamaz.", "Your name can't be empty.") })
        .max(60, { error: t("Ad en fazla 60 karakter olabilir.", "The name can be at most 60 characters.") }),
    })
    .safeParse({ displayName: formData.get("display_name") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("id", user.id);
  if (error) return { error: dbErrorMessage(error, t) };
  revalidatePath("/", "layout");
  return { success: t("Profilin güncellendi.", "Your profile has been updated.") };
}

/** Profildeki e-posta bildirimleri anahtarı: dokununca hemen kaydeder. */
export async function setEmailOptIn(on: boolean): Promise<FormState> {
  const user = await requireUser();
  const t = await getT();
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ email_opt_in: on === true }).eq("id", user.id);
  if (error) return { error: dbErrorMessage(error, t) };
  revalidatePath("/profil");
  return {};
}

/** Kapatılmış e-posta türleri (yeni sayı, hatırlatma, gazete yayında). */
export async function setEmailOff(kinds: EmailKind[]): Promise<FormState> {
  const user = await requireUser();
  const t = await getT();
  const off = EMAIL_KINDS.filter((kind) => Array.isArray(kinds) && kinds.includes(kind));
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ email_off: off }).eq("id", user.id);
  if (error) return { error: dbErrorMessage(error, t) };
  revalidatePath("/profil");
  return {};
}
