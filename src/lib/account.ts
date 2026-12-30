import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteAsset, deleteFolder } from "@/lib/cloudinary";
import { avatarPrefix } from "@/lib/media/avatar";
import { mediaPrefix } from "@/lib/media/limits";
import type { MediaKind } from "@/lib/types";

// Hesap silme. Kullanıcı silinince veritabanı profilini, yanıtlarını, oylarını, yorumlarını,
// tepkilerini, üyeliklerini ve cihazlarını kendiliğinden siler (on delete cascade). Burada
// kalan iş: yöneticisiz kalacak grup var mı bakmak, tek kişilik grupları ve dosyaları silmek.

interface Member {
  group_id: string;
  user_id: string;
  role: string;
}

/** Hesap silinirse ne olur: solo = yalnız olduğu gruplar (silinir), orphaned = tek yöneticisi olduğu, başkalarının da olduğu gruplar. */
export async function accountGroups(admin: SupabaseClient, userId: string) {
  const mine = await admin.from("group_members").select("group_id").eq("user_id", userId);
  if (mine.error) throw mine.error;
  const ids = (mine.data ?? []).map((m) => m.group_id as string);
  if (!ids.length) return { solo: [], orphaned: [] };
  const { data, error } = await admin.from("group_members").select("group_id, user_id, role").in("group_id", ids);
  if (error) throw error;
  const others = ((data ?? []) as Member[]).filter((m) => m.user_id !== userId);
  const solo = ids.filter((id) => !others.some((m) => m.group_id === id));
  const amAdmin = (id: string) => ((data ?? []) as Member[]).some((m) => m.group_id === id && m.user_id === userId && m.role === "admin");
  const orphaned = ids.filter((id) => !solo.includes(id) && amAdmin(id) && !others.some((m) => m.group_id === id && m.role === "admin"));
  return { solo, orphaned };
}

/** Hesabı siler. Yöneticisiz kalacak grup varsa hiçbir şey silmeden o grupların kimliklerini döner. */
export async function deleteAccount(admin: SupabaseClient, userId: string): Promise<{ orphaned: string[] }> {
  const { solo, orphaned } = await accountGroups(admin, userId);
  if (orphaned.length) return { orphaned };

  const { data: media, error: mediaError } = await admin.from("response_media").select("public_id, kind").eq("user_id", userId);
  if (mediaError) throw mediaError;

  // Önce hesap: burada hata olursa hiçbir şey silinmemiş olur.
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw error;

  if (solo.length) {
    const { error: groupError } = await admin.from("groups").delete().in("id", solo);
    if (groupError) console.error("[hesap] boş gruplar silinemedi", solo, groupError);
  }
  for (const file of (media ?? []) as Array<{ public_id: string; kind: MediaKind }>) await deleteAsset(file.public_id, file.kind);
  for (const prefix of [avatarPrefix(userId), ...solo.map((id) => mediaPrefix(id))]) await deleteFolder(prefix);
  return { orphaned: [] };
}
