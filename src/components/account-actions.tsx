"use client";

import { LoaderCircle, MonitorSmartphone, Trash2 } from "lucide-react";
import { useActionState, useRef, useState, useTransition } from "react";
import { deleteMyAccount, signOutEverywhere } from "@/actions/account";
import { useT } from "@/components/i18n";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

/** Profilin altında: tüm cihazlardan çıkış ve hesabı silme. */
export function AccountActions({ email }: { email: string }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action] = useActionState(deleteMyAccount, {});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function leaveAll() {
    if (!window.confirm(t("Bu cihaz dahil bütün cihazlarda oturumun kapatılsın mı?", "Log out on all your devices, including this one?"))) return;
    setError(null);
    startTransition(async () => {
      const result = await signOutEverywhere();
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold">{t("Tüm cihazlardan çık", "Log out everywhere")}</p>
          <p className="text-sm text-ink-soft">
            {t("Telefonunu kaybettiysen kullan. Diğer cihazların kapanması bir saati bulabilir.", "Use this if you lost your phone. Other devices can take up to an hour to log out.")}
          </p>
        </div>
        <Button variant="secondary" disabled={pending} onClick={leaveAll}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <MonitorSmartphone className="size-4" aria-hidden="true" />}
          {t("Hepsinden çık", "Log out all")}
        </Button>
      </div>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <div>
          <p className="font-bold">{t("Hesabımı sil", "Delete my account")}</p>
          <p className="text-sm text-ink-soft">{t("Hesabın ve yazdıkların kalıcı olarak silinir.", "Your account and everything you wrote are permanently deleted.")}</p>
        </div>
        <Button variant="danger" onClick={() => dialog.current?.showModal()}>
          <Trash2 className="size-4" aria-hidden="true" /> {t("Hesabımı sil", "Delete my account")}
        </Button>
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="delete-account-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[1.75rem] border border-line bg-paper p-5 text-ink shadow-lift backdrop:bg-black/40 sm:p-6"
      >
        <form action={action} className="space-y-4">
          <h2 id="delete-account-title" className="text-xl font-bold">
            {t("Hesabını silmek üzeresin", "You're about to delete your account")}
          </h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            <li>{t("Yazıların, fotoğrafların, oyların ve yorumların eski gazetelerden de silinir.", "Your answers, photos, votes and comments are removed from past newspapers too.")}</li>
            <li>{t("Tek üyesi olduğun gruplar da silinir.", "Groups where you're the only member are deleted as well.")}</li>
            <li>{t("Uygulamanın yedeğinde ve kaydedilmiş PDF'lerde kopyaları kalabilir.", "Copies may remain in the app's backup and in saved PDFs.")}</li>
            <li className="font-bold">{t("Bu işlem geri alınamaz.", "This can't be undone.")}</li>
          </ul>
          <Field label={t("Onaylamak için e-posta adresini yaz", "Type your email address to confirm")} htmlFor="delete-confirm" hint={email}>
            <Input id="delete-confirm" name="confirm" type="email" autoComplete="off" required />
          </Field>
          {state.error ? <Alert tone="error">{state.error}</Alert> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              {t("Vazgeç", "Cancel")}
            </Button>
            <SubmitButton variant="danger" pendingText={t("Siliniyor…", "Deleting…")}>
              {t("Kalıcı olarak sil", "Delete permanently")}
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
