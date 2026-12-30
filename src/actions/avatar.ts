"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getMyProfile, requireUser, type SessionUser } from "@/lib/auth";
import { deleteAsset, signUpload, verifyUploadResponse, type UploadSignature } from "@/lib/cloudinary";
import { imageUrl } from "@/lib/cloudinary-url";
import { dbErrorMessage, genericError } from "@/lib/errors";
import { getT } from "@/lib/i18n-server";
import { avatarIdFromUrl, avatarPrefix } from "@/lib/media/avatar";
import { MEDIA_LIMITS } from "@/lib/media/limits";
import { createClient } from "@/lib/supabase/server";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Tarayıcı fotoğrafı doğrudan Cloudinary'ye yükler; dosya adı imzalı ve kişinin kendi klasöründe. */
export async function createAvatarSignature(): Promise<{ signature: UploadSignature }> {
  const user = await requireUser();
  return { signature: signUpload(`${avatarPrefix(user.id)}${randomUUID()}`, "image") };
}

const uploadSchema = z.object({
  public_id: z.string().min(1).max(300),
  version: z.union([z.number(), z.string()]),
  signature: z.string().min(1).max(200),
  bytes: z.number().int().positive(),
});

/** Profildeki fotoğraf adresini değiştirir ve eskisini (bizde duruyorsa) siler. */
async function replaceAvatar(user: SessionUser, url: string | null): Promise<string | null> {
  const t = await getT();
  const old = avatarIdFromUrl((await getMyProfile())?.avatar_url, user.id);
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
  if (error) return dbErrorMessage(error, t);
  if (old && old !== avatarIdFromUrl(url, user.id)) await deleteAsset(old, "image");
  revalidatePath("/", "layout");
  return null;
}

export async function saveAvatar(upload: z.input<typeof uploadSchema>): Promise<Result> {
  const user = await requireUser();
  const t = await getT();
  const parsed = uploadSchema.safeParse(upload);
  if (!parsed.success) return { ok: false, error: genericError(t) };
  const file = parsed.data;

  // Dosya gerçekten Cloudinary'den mi geldi ve bu kişinin klasöründe mi?
  const genuine =
    file.public_id.startsWith(avatarPrefix(user.id)) &&
    !file.public_id.includes("..") &&
    verifyUploadResponse(file.public_id, file.version, file.signature);
  if (!genuine) return { ok: false, error: t("Yükleme doğrulanamadı. Lütfen tekrar dene.", "The upload couldn't be verified. Please try again.") };
  if (file.bytes > MEDIA_LIMITS.imageMaxBytes) {
    await deleteAsset(file.public_id, "image");
    return { ok: false, error: t("Dosya çok büyük.", "The file is too large.") };
  }

  const error = await replaceAvatar(user, imageUrl(file.public_id, { width: 256, height: 256 }));
  if (error) {
    await deleteAsset(file.public_id, "image");
    return { ok: false, error };
  }
  return { ok: true };
}

/** Fotoğrafı kaldırır; yerine adının baş harfleri görünür. */
export async function removeAvatar(): Promise<Result> {
  const user = await requireUser();
  const error = await replaceAvatar(user, null);
  return error ? { ok: false, error } : { ok: true };
}
