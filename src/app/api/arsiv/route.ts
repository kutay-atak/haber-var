import type { Browser } from "puppeteer-core";
import { archiveIssues, archivePage } from "@/lib/archive";
import { openBrowser, pagePdf } from "@/lib/pdf";
import { serverEnv } from "@/lib/server-env";

// Drive'da PDF'i olmayan yayımlanmış sayıları kaydeder. Sayı yayımlanınca ve her gün
// zamanlanmış işten çağrılır (requestArchive).
export const maxDuration = 300;

export async function POST(request: Request) {
  const secret = serverEnv.cronSecret;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Yetkisiz", { status: 401 });
  }
  let browser: Browser | null = null;
  try {
    const summary = await archiveIssues(async (issueId) => {
      // Tarayıcı sadece gerçekten kaydedilecek bir sayı varsa açılır.
      browser ??= await openBrowser();
      const { url, cookies } = archivePage(issueId);
      return pagePdf(browser, url, cookies);
    }, 150_000);
    return Response.json(summary);
  } finally {
    await (browser as Browser | null)?.close().catch(() => {});
  }
}
