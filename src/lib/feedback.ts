import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/email/send";
import { renderEmail } from "@/lib/email/templates";
import { appUrl, serverEnv } from "@/lib/server-env";

// Profildeki geri bildirim kutusu: yazılanlar uygulamanın sahibine e-postayla gider, saklanmaz.
//
// Kötüye kullanıma karşı:
//  • Alıcı adres sadece sunucuda (FEEDBACK_EMAIL, yoksa GMAIL_USER); tarayıcıya hiç gitmez.
//  • Kişi başına ve toplamda günlük sınır. Aynı Gmail hesabı grup e-postalarını da gönderir;
//    biri kutuyu doldurup o hesabın günlük kotasını bitirememeli.
//  • Sayaç app_secrets tablosunda (sadece sunucu erişir): "feedback:2026-12-30:007" → kişinin kimliği.
//    Sıra numarası birincil anahtar olduğu için aynı anda gelen istekler sınırı aşamaz.

export const FEEDBACK_MAX_LENGTH = 2000;
export const FEEDBACK_PER_PERSON = 5;
export const FEEDBACK_PER_DAY = 50;

export type FeedbackResult = "sent" | "limit" | "failed";

/** Bugünün sıradaki numarasını ayırır. Sınır dolduysa false; veritabanı hatasında fırlatır. */
async function takeSlot(admin: SupabaseClient, userId: string): Promise<boolean> {
  const today = `feedback:${new Date().toISOString().slice(0, 10)}:`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await admin.from("app_secrets").select("key, value").like("key", `${today}%`);
    if (error) throw error;
    const rows = (data ?? []) as { key: string; value: string }[];
    if (rows.length >= FEEDBACK_PER_DAY || rows.filter((r) => r.value === userId).length >= FEEDBACK_PER_PERSON) return false;

    const next = String(rows.length + 1).padStart(3, "0");
    const { error: insertError } = await admin.from("app_secrets").insert({ key: today + next, value: userId });
    if (!insertError) {
      // Eski günlerin sayaçları artık gereksiz.
      await admin.from("app_secrets").delete().like("key", "feedback:%").lt("key", today);
      return true;
    }
    // 23505: numarayı aynı anda başka bir istek aldı, yeniden say.
    if (insertError.code !== "23505") throw insertError;
  }
  return false;
}

export async function deliverFeedback(
  admin: SupabaseClient,
  person: { id: string; name: string; email: string | null },
  text: string,
  send: typeof sendEmail = sendEmail,
): Promise<FeedbackResult> {
  const to = serverEnv.feedbackEmail;
  if (!to) {
    console.warn("[geri bildirim] FEEDBACK_EMAIL / GMAIL_USER tanımlı değil");
    return "failed";
  }
  try {
    if (!(await takeSlot(admin, person.id))) return "limit";
  } catch (error) {
    // Sınır denetlenemiyorsa gönderme.
    console.error("[geri bildirim] sayaç", error);
    return "failed";
  }
  const name = person.name.replace(/\s+/g, " ").trim();
  const ok = await send({
    to,
    // Yanıtla'ya basınca yazan kişiye gider.
    ...(person.email ? { replyTo: person.email } : {}),
    subject: `Haber Var geri bildirimi: ${name}`,
    // renderEmail bütün metni HTML'e karşı kaçışlar.
    ...renderEmail({
      preheader: text.slice(0, 120),
      heading: "Yeni geri bildirim",
      paragraphs: text.split(/\n+/).filter((line) => line.trim()),
      cta: { label: "Haber Var'ı aç", url: appUrl() },
      footer: `Gönderen: ${name}${person.email ? ` (${person.email})` : ""}. Bu metni bir kullanıcı yazdı; içindeki bağlantılara dikkat et.`,
    }),
  });
  return ok ? "sent" : "failed";
}
