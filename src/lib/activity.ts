import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

// "Aktif üye": yayımlanmış son sayıya soru eklemiş, yanıt yazmış ya da oy vermiş üye. Hiçbirini
// yapmayan inaktiftir. O sayı başladıktan sonra katılan biri aktif sayılır; grubun henüz
// yayımlanmış sayısı yoksa herkes aktiftir.
// Soru ekleyen, issue_questions.asked_by'dır (sıradaki sayıya önerilen sorular). Yöneticinin sayıya
// doğrudan koyduğu sorularda ekleyen kayıtlı değildir.
// Yeni sayı ve hatırlatma bildirimlerinin metni ile üye listesindeki etiket buna göre değişir.
// "Kim daha çok?" seçeneklerini etkilemez: orada bütün üyeler çıkar.

/** Kaç yayımlanmış sayıya bakılır. */
export const ACTIVE_WINDOW = 1;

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

type ResponseRow = { issue_id: string; user_id: string; body: string; response_media: unknown[] | null };

/**
 * Grubun aktif üyeleri. Yönetici istemcisiyle okur ("Kim daha çok?" oyları gizli olduğu için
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
    const [responsesRes, votesRes, questionsRes] = await Promise.all([
      admin.from("responses").select("issue_id, user_id, body, response_media ( id )").in("issue_id", ids),
      admin.from("votes").select("issue_id, user_id").in("issue_id", ids),
      admin.from("issue_questions").select("issue_id, asked_by").in("issue_id", ids),
    ]);
    if (responsesRes.error) throw responsesRes.error;
    if (votesRes.error) throw votesRes.error;
    if (questionsRes.error) throw questionsRes.error;
    // Boş bırakılmış taslak katılım sayılmaz (issue_participants ile aynı kural).
    const wrote = ((responsesRes.data ?? []) as ResponseRow[]).filter((r) => r.body.trim() || r.response_media?.length);
    const asked = ((questionsRes.data ?? []) as { issue_id: string; asked_by: string | null }[]).flatMap((q) =>
      q.asked_by ? [{ issue_id: q.issue_id, user_id: q.asked_by }] : [],
    );
    participation = [...wrote, ...((votesRes.data ?? []) as Participation[]), ...asked].map(({ issue_id, user_id }) => ({ issue_id, user_id }));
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
