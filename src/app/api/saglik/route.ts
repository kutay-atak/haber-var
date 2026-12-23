import { createAdminClient } from "@/lib/supabase/admin";

// Uyanık tutma: GitHub Actions bu adresi her gün çağırır (.github/workflows/uyanik-tut.yml).
// Küçük bir sorgu Supabase'i kullanılmış sayar; günlük zamanlanmış iş bir gün çalışmasa bile
// ücretsiz proje 7 gün sonra uyku moduna geçmez. Hiçbir veri döndürmez.
export async function GET() {
  try {
    const { error } = await createAdminClient()
      .from("groups")
      .select("id", { head: true, count: "exact" })
      .limit(1);
    if (error) throw error;
    return Response.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[saglik]", error);
    return Response.json(
      { ok: false },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
