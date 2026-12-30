import "server-only";
import { googleConfigured } from "@/lib/backup";
import { appUrl, serverEnv } from "@/lib/server-env";

/**
 * Bekleyen PDF'leri ayrı bir istekte hazırlatır (Chromium bu sayfanın paketine girmesin).
 * Hata ya da gecikme çağıranı etkilemez; kaçan sayı günlük işte yeniden denenir.
 */
export async function requestArchive(): Promise<unknown> {
  const secret = serverEnv.cronSecret;
  if (!secret || !googleConfigured()) return null;
  try {
    const res = await fetch(`${appUrl()}/api/arsiv`, { method: "POST", headers: { authorization: `Bearer ${secret}` }, cache: "no-store" });
    return await res.json();
  } catch (error) {
    console.error("[arşiv] başlatılamadı", error);
    return null;
  }
}
