import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

// "Aktif yazar": son 3 yayımlanmış sayının en az birinde yanıt yazmış ya da oy vermiş üye.
// Gruba sonradan katılan biri, katıldıktan sonra 3 sayı geçene kadar aktif sayılır;
// grubun henüz 3 yayımlanmış sayısı yoksa herkes aktiftir.
// "Kim daha çok?" seçenekleri ile yeni sayı ve hatırlatma bildirimlerinin metni buna göre değişir.

export const ACTIVE_WINDOW = 3;

export interface ActivityIssue {
  id: string;
  opened_at: string | null;
  created_at: string;
  published_at: string | null;
}

export interface ActivityMember {
  user_id: string;
  joined_at: string;
}

export interface Participation {
  issue_id: string;
  user_id: string;
}

/** Saf hesap: hangi üyeler aktif. */
export function computeActiveMembers(members: ActivityMember[], issues: ActivityIssue[], participation: Participation[]): Set<string> {
  const recent = issues
    .filter((i) => i.published_at)
    .sort((a, b) => Date.parse(b.published_at!) - Date.parse(a.published_at!))
    .slice(0, ACTIVE_WINDOW);
  const tookPart = new Set(participation.map((p) => `${p.issue_id}:${p.user_id}`));
  const active = new Set<string>();
  for (const m of members) {
    const joined = Date.parse(m.joined_at);
    // Bir sayı, başladığında gruptaysan senin için bir fırsattı; ortasında katıldıysan sayılmaz.
    const chances = recent.filter((i) => Date.parse(i.opened_at ?? i.created_at) >= joined).length;
    if (chances < ACTIVE_WINDOW || recent.some((i) => tookPart.has(`${i.id}:${m.user_id}`))) active.add(m.user_id);
  }
  return active;
}

/**
 * "Kim daha çok?" seçenekleri: aktif yazarlar, bu sayıda yazan ya da oy veren herkes ve kişinin
 * daha önce oy verdiği üye (listeden düşmüş birine verilmiş oy kaybolmasın). Aktiflik okunamadıysa
 * (null) ya da ikiden az kişi kalıyorsa bütün üyeler.
 */
export function whoCandidates<M extends { user_id: string }>(
  members: M[],
  active: Set<string> | null,
  participantIds: string[],
  myPicks: Array<string | null | undefined>,
): M[] {
  if (!active) return members;
  const keep = new Set<string>([...active, ...participantIds, ...myPicks.filter((id): id is string => Boolean(id))]);
  const candidates = members.filter((m) => keep.has(m.user_id));
  return candidates.length >= 2 ? candidates : members;
}

type ResponseRow = { issue_id: string; user_id: string; body: string; response_media: unknown[] | null };

/**
 * Grubun aktif yazarları. Yönetici istemcisiyle okur ("Kim daha çok?" oyları gizli olduğu için
 * üyenin kendi oturumu herkesin katılımını göremez); dışarı sadece kimlik listesi çıkar.
 */
export async function activeMemberIds(groupId: string, admin: SupabaseClient = createAdminClient()): Promise<Set<string>> {
  const [issuesRes, membersRes] = await Promise.all([
    admin
      .from("issues")
      .select("id, opened_at, created_at, published_at")
      .eq("group_id", groupId)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(ACTIVE_WINDOW),
    admin.from("group_members").select("user_id, joined_at").eq("group_id", groupId),
  ]);
  if (issuesRes.error) throw issuesRes.error;
  if (membersRes.error) throw membersRes.error;
  const issues = (issuesRes.data ?? []) as ActivityIssue[];
  const ids = issues.map((i) => i.id);

  let participation: Participation[] = [];
  if (ids.length) {
    const [responsesRes, votesRes] = await Promise.all([
      admin.from("responses").select("issue_id, user_id, body, response_media ( id )").in("issue_id", ids),
      admin.from("votes").select("issue_id, user_id").in("issue_id", ids),
    ]);
    if (responsesRes.error) throw responsesRes.error;
    if (votesRes.error) throw votesRes.error;
    // Boş bırakılmış taslak katılım sayılmaz (issue_participants ile aynı kural).
    const wrote = ((responsesRes.data ?? []) as ResponseRow[]).filter((r) => r.body.trim() || r.response_media?.length);
    participation = [...wrote, ...((votesRes.data ?? []) as Participation[])].map(({ issue_id, user_id }) => ({ issue_id, user_id }));
  }
  return computeActiveMembers((membersRes.data ?? []) as ActivityMember[], issues, participation);
}

/** Hata olursa herkesi aktif say: bir okuma hatası kimseyi listeden düşürmesin. */
export async function activeMemberIdsOrAll(groupId: string, admin?: SupabaseClient): Promise<Set<string> | null> {
  try {
    return await activeMemberIds(groupId, admin);
  } catch (error) {
    console.error("[aktif]", groupId, error);
    return null;
  }
}
