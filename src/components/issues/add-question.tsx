"use client";

import { ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addIssueQuestion, type AddQuestionInput } from "@/actions/issues";
import { useT } from "@/components/i18n";
import { CustomQuestion } from "@/components/questions/custom-question";
import { QuestionPool } from "@/components/questions/question-pool";
import { Alert } from "@/components/ui/alert";
import { MAX_QUESTIONS_PER_ISSUE } from "@/lib/issues";
import type { BankQuestion } from "@/lib/types";

/**
 * Yönetici araçları: devam eden sayıya soru ekleme. Kendi sorunu yaz ya da havuzdan seç; soru
 * sayının sonuna gelir, yazılmış yanıtlar kalır.
 */
export function AddIssueQuestion({
  issueId,
  count,
  bank,
  usedIds,
  inIssueIds,
}: {
  issueId: string;
  /** Sayıdaki soru sayısı */
  count: number;
  bank: BankQuestion[];
  /** Grubun önceki sayılarında sorulmuş havuz soruları */
  usedIds: string[];
  /** Bu sayıda zaten olan havuz soruları */
  inIssueIds: string[];
}) {
  const t = useT();
  const router = useRouter();
  const [poolOpen, setPoolOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const full = count >= MAX_QUESTIONS_PER_ISSUE;

  function add(input: AddQuestionInput) {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await addIssueQuestion(issueId, input);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setNotice(
        t(
          "Soru eklendi, sayının sonunda.",
          "Question added at the end of the issue.",
        ),
      );
      router.refresh();
    });
  }

  return (
    <div className="space-y-4 rounded-2xl bg-sand/60 p-4">
      <div className="space-y-1">
        <p className="font-bold">
          ➕ {t("Bu sayıya soru ekle", "Add a question to this issue")}{" "}
          <span className="text-sm text-ink-soft">
            ({count}/{MAX_QUESTIONS_PER_ISSUE})
          </span>
        </p>
        {full ? null : (
          <p className="text-sm text-ink-soft">
            {t(
              "Yeni soru sayının sonuna eklenir, yazılmış yanıtlar olduğu gibi kalır. Daha önce yazanlar onu sayfaya dönünce görür; haber vermek için sayfanın başındaki linki gruba gönderebilirsin.",
              "The new question goes at the end of the issue, and answers already written stay as they are. People who already wrote will see it when they come back; to let them know, post the link at the top of this page in the group chat.",
            )}
          </p>
        )}
      </div>

      {full ? (
        <p className="text-sm font-semibold">
          {t(
            `Bu sayıda ${MAX_QUESTIONS_PER_ISSUE} soru var, daha fazla eklenemez.`,
            `This issue has ${MAX_QUESTIONS_PER_ISSUE} questions, the most it can have.`,
          )}
        </p>
      ) : (
        <>
          <CustomQuestion disabled={pending} onAdd={add} />
          <div>
            <button
              type="button"
              onClick={() => setPoolOpen((v) => !v)}
              aria-expanded={poolOpen}
              className="flex items-center gap-1.5 text-sm font-bold text-terracotta-deep hover:underline"
            >
              <ChevronDown
                className={`size-4 transition ${poolOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
              {t("Hazır sorulardan seç", "Pick from ready-made questions")}
            </button>
            {poolOpen ? (
              <div className="mt-3">
                <QuestionPool
                  bank={bank}
                  usedIds={new Set(usedIds)}
                  selectedIds={new Set(inIssueIds)}
                  disabled={pending}
                  heading={t("Soru havuzu", "Question pool")}
                  onPick={(q) =>
                    add({
                      text: q.text,
                      kind: q.kind,
                      options: q.options,
                      sourceId: q.id,
                    })
                  }
                />
              </div>
            ) : null}
          </div>
        </>
      )}

      {notice ? <Alert tone="success">{notice}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
    </div>
  );
}
