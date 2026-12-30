import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PersonSummary } from "@/lib/types";

/**
 * Gruptan ayrılanların adı ve fotoğrafı, eski gazetelerde kendi adlarıyla kalsınlar diye.
 * RLS sadece ortak grubu olanların profilini gösterdiği için yönetici istemcisiyle okur; bu yüzden
 * sadece okuyanın zaten görebildiği satırlardan (yanıt, yorum, tepki, oy) gelen kimliklerle çağır.
 * Hata olursa boş döner: gazete yine açılır, ad yerine "Bir arkadaş" yazar.
 */
export async function getFormerMembers(
  ids: Iterable<string | null | undefined>,
  admin: () => SupabaseClient = createAdminClient,
): Promise<Map<string, PersonSummary>> {
  const unique = [...new Set(ids)].filter((id): id is string => Boolean(id));
  if (!unique.length) return new Map();
  try {
    const { data, error } = await admin().from("profiles").select("id, display_name, avatar_url").in("id", unique);
    if (error) throw error;
    return new Map(
      ((data ?? []) as Array<PersonSummary & { id: string }>).map(({ id, display_name, avatar_url }) => [id, { display_name, avatar_url }]),
    );
  } catch (error) {
    console.error("[gazete] eski üyeler okunamadı", error);
    return new Map();
  }
}
