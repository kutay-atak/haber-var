"use client";

import { LoaderCircle, MessageCircle, Send } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { sendFeedback } from "@/actions/feedback";
import { useT } from "@/components/i18n";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";

/** Düğme ve açtığı küçük kutu. Yazılan, uygulamanın sahibine e-postayla gider. */
export function FeedbackButton() {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function open() {
    setSent(false);
    setError(null);
    dialog.current?.showModal();
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await sendFeedback(text);
        if (result.ok) {
          setText("");
          setSent(true);
        } else {
          setError(result.error);
        }
      } catch {
        setError(t("Gönderilemedi. Biraz sonra tekrar dene.", "It couldn't be sent. Try again in a while."));
      }
    });
  }

  return (
    <>
      <Button variant="secondary" onClick={open}>
        <MessageCircle className="size-4" aria-hidden="true" /> {t("Geri bildirim yaz", "Write feedback")}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="feedback-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[1.75rem] border border-line bg-paper p-5 text-ink shadow-lift backdrop:bg-ink/40 sm:p-6"
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <h2 id="feedback-title" className="text-xl font-bold">
            {t("Geri bildirim", "Feedback")}
          </h2>
          {sent ? (
            <Alert tone="success">{t("Gönderildi, teşekkürler!", "Sent, thank you!")}</Alert>
          ) : (
            <>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={2000}
                required
                disabled={pending}
                aria-labelledby="feedback-title"
                aria-describedby="feedback-hint"
                placeholder={t("Bir öneri, bir hata, aklına gelen her şey…", "A suggestion, a bug, anything on your mind…")}
              />
              <p id="feedback-hint" className="text-sm text-ink-soft">
                {t(
                  "Haber Var'ı yapan kişiye e-postayla gider. Yanıt verebilmesi için adın ve e-posta adresin de eklenir.",
                  "This is emailed to the person who makes Haber Var. Your name and email address are included so they can reply.",
                )}
              </p>
              {error ? <Alert tone="error">{error}</Alert> : null}
            </>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              {t("Kapat", "Close")}
            </Button>
            {sent ? null : (
              <Button type="submit" disabled={pending || !text.trim()}>
                {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Send className="size-4" aria-hidden="true" />}{" "}
                {t("Gönder", "Send")}
              </Button>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}
