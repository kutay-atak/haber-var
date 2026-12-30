import { publicEnv } from "@/lib/env";
import { MEDIA_ROOT } from "./limits";

/** Profil fotoğrafları: haber-var/avatars/<kişi>/<dosya> */
export function avatarPrefix(userId: string): string {
  return `${MEDIA_ROOT}/avatars/${userId}/`;
}

/**
 * Profildeki adresten Cloudinary dosya adı. Sadece bu kişinin kendi klasöründeki dosya için;
 * Google fotoğrafı ya da başka bir adres için null (o dosyayı silmeye kalkmayalım).
 */
export function avatarIdFromUrl(url: string | null | undefined, userId: string): string | null {
  if (!url?.startsWith(`https://res.cloudinary.com/${publicEnv.cloudinaryCloudName}/image/upload/`)) return null;
  const start = url.indexOf(`/${avatarPrefix(userId)}`);
  if (start < 0) return null;
  const id = url.slice(start + 1);
  return /^[\w-]+$/.test(id.slice(avatarPrefix(userId).length)) ? id : null;
}
