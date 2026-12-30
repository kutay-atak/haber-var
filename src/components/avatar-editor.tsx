"use client";

import { Camera, LoaderCircle, Trash2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { createAvatarSignature, removeAvatar, saveAvatar } from "@/actions/avatar";
import { useT } from "@/components/i18n";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { compressImage, MediaError } from "@/lib/media/compress-image";
import { MEDIA_LIMITS } from "@/lib/media/limits";
import { uploadToCloudinary } from "@/lib/media/upload";

/** Profil sayfasının başı: fotoğraf, ad ve fotoğrafı ekleme / değiştirme / kaldırma. */
export function AvatarEditor({ name, src }: { name: string; src: string | null }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(work: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await work();
        if (!result.ok) setError(result.error);
      } catch (e) {
        setError(e instanceof MediaError ? e.message : t("Bir hata oldu. Tekrar dene.", "Something went wrong. Try again."));
      }
    });
  }

  function upload(file: File) {
    run(async () => {
      const { blob } = await compressImage(file, MEDIA_LIMITS.avatarMaxSide);
      const { signature } = await createAvatarSignature();
      const done = await uploadToCloudinary(blob, signature, () => {});
      return saveAvatar({ public_id: done.public_id, version: done.version, signature: done.signature, bytes: done.bytes });
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <Avatar name={name} src={src} size="xl" className={pending ? "opacity-50" : undefined} />
        <div className="min-w-0">
          <p className="font-hand text-2xl text-terracotta-deep">{t("Merhaba", "Hello")}</p>
          <h1 className="text-4xl font-semibold break-words">{name}</h1>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) upload(file);
          }}
        />
        <Button variant="secondary" size="sm" disabled={pending} onClick={() => input.current?.click()}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Camera className="size-4" aria-hidden="true" />}
          {src ? t("Fotoğrafı değiştir", "Change photo") : t("Fotoğraf ekle", "Add photo")}
        </Button>
        {src ? (
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(removeAvatar)}>
            <Trash2 className="size-4" aria-hidden="true" /> {t("Fotoğrafı kaldır", "Remove photo")}
          </Button>
        ) : null}
      </div>
      {error ? <Alert tone="error">{error}</Alert> : null}
    </div>
  );
}
