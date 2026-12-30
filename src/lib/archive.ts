import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { connectDrive, ownerGroups, pdfFolder } from "@/lib/backup";
import { LOCALE_COOKIE } from "@/lib/i18n";
import { createPdfPass, PDF_PASS_COOKIE } from "@/lib/pdf-pass";
import { appUrl } from "@/lib/server-env";
import { createAdminClient } from "@/lib/supabase/admin";

// Site sahibinin üye olduğu gruplarda yayımlanan her sayının PDF'i Drive'ındaki "Haber Var yedek / gazeteler"
// klasörüne bir kez kaydedilir. Yayımlanınca hemen, kaçan olursa günlük zamanlanmış işte.
// Hangi sayının kaydedildiği app_secrets tablosunda durur: "pdf:<sayı>" → "done" ya da başlama zamanı.

const STALE_MS = 10 * 60_000;

export interface ArchiveSummary {
  configured: boolean;
  saved: number;
  /** Kimsenin yazmadığı sayılar: PDF'i olmaz. */
  empty: number;
  failed: number;
  /** Süre yetmedi, sonraki çalışmada devam eder. */
  pending: number;
  error?: string;
}

/** Sayfayı PDF'e çeviren iş; testlerde sahtesi verilir. */
export type Render = (issueId: string) => Promise<Buffer | null>;

interface PublishedIssue {
  id: string;
  number: number;
  published_at: string;
  groups: { name: string } | null;
}

/** Aynı sayıyı aynı anda iki çalışma birden kaydetmesin. */
async function claim(admin: SupabaseClient, issueId: string): Promise<boolean> {
  const key = `pdf:${issueId}`;
  const { error } = await admin.from("app_secrets").insert({ key, value: String(Date.now()) });
  if (!error) return true;
  if (error.code !== "23505") throw error;
  const { data } = await admin.from("app_secrets").select("value").eq("key", key).maybeSingle();
  if (!data || data.value === "done" || Date.now() - Number(data.value) < STALE_MS) return false;
  // Yarıda kalmış: bir çalışma devralır.
  const { data: taken, error: takeError } = await admin
    .from("app_secrets")
    .update({ value: String(Date.now()) })
    .eq("key", key)
    .eq("value", data.value)
    .select("key");
  if (takeError) throw takeError;
  return Boolean(taken?.length);
}

export function pdfName(issue: PublishedIssue): string {
  const group = (issue.groups?.name ?? "Grup").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim();
  return `${group} - Sayı ${issue.number} (${issue.published_at.slice(0, 10)}).pdf`;
}

export async function archiveIssues(render: Render, budgetMs: number): Promise<ArchiveSummary> {
  const deadline = Date.now() + budgetMs;
  const summary: ArchiveSummary = { configured: false, saved: 0, empty: 0, failed: 0, pending: 0 };
  try {
    const admin = createAdminClient();
    const drive = await connectDrive(admin);
    if (!drive) return summary;
    summary.configured = true;

    const groups = await ownerGroups(admin, drive);
    if (!groups.length) return summary;
    const [issuesRes, doneRes] = await Promise.all([
      // En yeni sayı önce: yeni çıkan gazete eskileri beklemesin.
      admin.from("issues").select("id, number, published_at, groups ( name )").eq("status", "published").in("group_id", groups).order("published_at", { ascending: false }),
      admin.from("app_secrets").select("key").like("key", "pdf:%").eq("value", "done"),
    ]);
    if (issuesRes.error) throw issuesRes.error;
    if (doneRes.error) throw doneRes.error;
    const done = new Set((doneRes.data ?? []).map((row) => row.key as string));
    const waiting = ((issuesRes.data ?? []) as unknown as PublishedIssue[]).filter((i) => !done.has(`pdf:${i.id}`));
    if (!waiting.length) return summary;
    const folder = await pdfFolder(admin, drive);

    for (const issue of waiting) {
      if (Date.now() > deadline) {
        summary.pending += 1;
        continue;
      }
      if (!(await claim(admin, issue.id))) continue;
      try {
        const pdf = await render(issue.id);
        if (pdf) await drive.upload(pdfName(issue), folder, "application/pdf", pdf);
        await admin.from("app_secrets").upsert({ key: `pdf:${issue.id}`, value: "done" }, { onConflict: "key" });
        summary[pdf ? "saved" : "empty"] += 1;
      } catch (error) {
        summary.failed += 1;
        console.error("[arşiv]", issue.id, error);
        await admin.from("app_secrets").delete().eq("key", `pdf:${issue.id}`);
      }
    }
  } catch (error) {
    summary.error = error instanceof Error ? error.message : String(error);
    console.error("[arşiv]", error);
  }
  return summary;
}

/** PDF'i hazırlayan tarayıcının açacağı adres ve çerezleri. */
export function archivePage(issueId: string) {
  const url = `${appUrl()}/arsiv/${issueId}`;
  return {
    url,
    cookies: [
      { name: PDF_PASS_COOKIE, value: createPdfPass(issueId) },
      { name: LOCALE_COOKIE, value: "tr" },
    ].map((cookie) => ({ ...cookie, domain: new URL(url).hostname, path: "/", httpOnly: true, secure: url.startsWith("https:"), sameSite: "Lax" as const })),
  };
}
