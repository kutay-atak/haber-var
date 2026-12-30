"use server";

import { getMyProfile, requireUser } from "@/lib/auth";
import { genericError } from "@/lib/errors";
import { deliverFeedback, FEEDBACK_MAX_LENGTH } from "@/lib/feedback";
import { getT } from "@/lib/i18n-server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Profildeki geri bildirim kutusu. Gönderen kimliği oturumdan gelir, formdan değil. */
export async function sendFeedback(body: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireUser();
  const t = await getT();
  const text = typeof body === "string" ? body.trim() : "";
  if (!text) return { ok: false, error: t("Önce bir şey yaz.", "Write something first.") };
  if (text.length > FEEDBACK_MAX_LENGTH) {
    return { ok: false, error: t("Geri bildirim en fazla 2000 karakter olabilir.", "Feedback can be at most 2000 characters.") };
  }
  const profile = await getMyProfile();
  if (!profile) return { ok: false, error: genericError(t) };

  const result = await deliverFeedback(createAdminClient(), { id: user.id, name: profile.display_name, email: user.email }, text);
  if (result === "sent") return { ok: true };
  return {
    ok: false,
    error:
      result === "limit"
        ? t("Bugünlük sınır doldu. Yarın tekrar dene.", "Today's limit has been reached. Try again tomorrow.")
        : t("Gönderilemedi. Biraz sonra tekrar dene.", "It couldn't be sent. Try again in a while."),
  };
}
