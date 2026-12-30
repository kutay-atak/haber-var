import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/server-env";

// PDF'i hazırlayan tarayıcının oturumu yoktur; /arsiv/<sayı> sayfasını bu geçişle açar.
// Geçiş tek bir sayı için ve birkaç dakika geçerlidir, adres satırında değil çerezde taşınır.

export const PDF_PASS_COOKIE = "hv-pdf";
const VALID_MS = 5 * 60_000;

const sign = (secret: string, issueId: string, expires: string) => createHmac("sha256", secret).update(`pdf:${issueId}:${expires}`).digest("hex");

export function createPdfPass(issueId: string, now = Date.now()): string {
  const secret = serverEnv.cronSecret;
  if (!secret) throw new Error("CRON_SECRET tanımlı değil");
  const expires = String(now + VALID_MS);
  return `${expires}.${sign(secret, issueId, expires)}`;
}

export function isValidPdfPass(pass: string | undefined, issueId: string, now = Date.now()): boolean {
  const secret = serverEnv.cronSecret;
  const [expires, signature] = pass?.split(".") ?? [];
  if (!secret || !expires || !signature || !(Number(expires) > now)) return false;
  const a = Buffer.from(sign(secret, issueId, expires));
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
