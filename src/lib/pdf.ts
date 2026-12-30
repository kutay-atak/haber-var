import "server-only";
import { existsSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import chromium from "@sparticuz/chromium";
import puppeteer, { type Browser, type CookieData } from "puppeteer-core";

// Gazetenin PDF'i: sayfa sunucudaki bir Chromium'da açılır ve "Yazdır / PDF" ile aynı
// baskı görünümüyle kaydedilir. Sadece /api/arsiv kullanır; Chromium başka sayfaların
// paketine girmesin diye bu dosyayı oradan başka yerde içe aktarma.

// Sunucuda emoji yazı tipi yok; Chromium /tmp/fonts klasörüne bakar.
const EMOJI_FONT = "https://cdn.jsdelivr.net/gh/googlefonts/noto-emoji@v2.047/fonts/NotoColorEmoji.ttf";

async function installEmojiFont() {
  const file = "/tmp/fonts/NotoColorEmoji.ttf";
  if (existsSync(file)) return;
  try {
    const res = await fetch(EMOJI_FONT, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(String(res.status));
    await mkdir("/tmp/fonts", { recursive: true });
    await writeFile(`${file}.part`, Buffer.from(await res.arrayBuffer()));
    await rename(`${file}.part`, file);
  } catch (error) {
    // Emojisiz bir PDF, hiç PDF olmamasından iyidir.
    console.error("[pdf] emoji yazı tipi alınamadı", error);
  }
}

export async function openBrowser(): Promise<Browser> {
  // Yerelde: CHROMIUM_PATH ile bilgisayardaki Chrome.
  const local = process.env.CHROMIUM_PATH;
  if (local) return puppeteer.launch({ executablePath: local, headless: true });
  await installEmojiFont();
  return puppeteer.launch({
    // Sayfa sadece kendi içeriğimizi gösterir; tarayıcının web güvenliği açık kalsın.
    args: chromium.args.filter((arg) => arg !== "--disable-web-security" && arg !== "--allow-running-insecure-content"),
    executablePath: await chromium.executablePath(),
    headless: "shell",
  });
}

/** Sayfanın PDF'i; sayfada gazete yoksa (kimse yazmamış) null. */
export async function pagePdf(browser: Browser, url: string, cookies: CookieData[]): Promise<Buffer | null> {
  const context = await browser.createBrowserContext();
  try {
    await context.setCookie(...cookies);
    const page = await context.newPage();
    await page.setViewport({ width: 1200, height: 1600 });
    const res = await page.goto(url, { waitUntil: "load", timeout: 45_000 });
    if (!res?.ok()) throw new Error(`Gazete sayfası açılmadı (${res?.status() ?? "yanıt yok"})`);
    if (!(await page.$(".np-root"))) return null;
    await page.emulateMediaType("print");
    // Fotoğraflar ekrana gelince yüklenir (lazy); baskıdan önce hepsi hazır olsun.
    await page.evaluate(async () => {
      const images = [...document.images];
      for (const img of images) img.loading = "eager";
      const loaded = Promise.all(images.map((img) => img.decode().catch(() => {})));
      await Promise.race([loaded, new Promise((done) => setTimeout(done, 30_000))]);
      await document.fonts.ready;
    });
    return Buffer.from(await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true, timeout: 60_000 }));
  } finally {
    await context.close();
  }
}
