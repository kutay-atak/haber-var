import { CalendarClock, Palette, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";
import { AnswerForm } from "@/components/answer/answer-form";
import { AddIssueQuestion } from "@/components/issues/add-question";
import { DraftIssueAdminControls, OpenIssueAdminControls } from "@/components/issues/admin-controls";
import { Newspaper } from "@/components/newspaper/newspaper";
import { SocialProvider } from "@/components/newspaper/social";
import { NewspaperToolbar } from "@/components/newspaper/toolbar";
import { AvatarStack } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Countdown, LocalDateTime } from "@/components/ui/client-time";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { ShareButtons } from "@/components/ui/share-buttons";
import { requireUser } from "@/lib/auth";
import { getMembers } from "@/lib/data/groups";
import {
  getIssue,
  getIssueQuestions,
  getMyAnswers,
  getMyVotes,
  getParticipantIds,
  getQuestionBank,
  getUsedQuestionIds,
} from "@/lib/data/issues";
import { getNewspaperData, getSocialData } from "@/lib/data/newspaper";
import { parseDesign } from "@/lib/design";
import { requestTime } from "@/lib/format";
import { effectiveStatus, issueLabel, templateFromSlug, TEMPLATES, templateText } from "@/lib/issues";
import { runNotifications } from "@/lib/notifications";
import { activeMemberIdsOrAll, whoCandidates } from "@/lib/activity";
import { appUrl } from "@/lib/server-env";
import { isUuid } from "@/lib/utils";
import { translator } from "@/lib/i18n";
import { getLocale, getT } from "@/lib/i18n-server";

const loadIssue = cache(async (id: string) => {
  if (!isUuid(id)) return null;
  const user = await requireUser(`/sayi/${id}`);
  const issue = await getIssue(id, user.id);
  return issue ? { user, issue } : null;
});

export async function generateMetadata({ params }: PageProps<"/sayi/[id]">): Promise<Metadata> {
  const loaded = await loadIssue((await params).id);
  const t = await getT();
  if (!loaded) return { title: t("Sayı bulunamadı", "Issue not found") };
  return { title: `${loaded.issue.group.name} · ${issueLabel(loaded.issue, t)}` };
}

export default async function IssuePage({ params, searchParams }: PageProps<"/sayi/[id]">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const loaded = await loadIssue(id);
  if (!loaded) notFound();
  const { user, issue } = loaded;
  const isAdmin = issue.myRole === "admin";
  const now = requestTime();
  const status = effectiveStatus(issue, now);
  const backToGroup = { href: `/gruplar/${issue.group_id}`, label: issue.group.name };
  const studioHref = `/sayi/${issue.id}/tasarim`;
  const locale = await getLocale();
  const t = translator(locale);

  // ── Yayımlandı: gazete ──────────────────────────────────────────────────
  if (status === "published") {
    // Süre yeni dolduysa sayıyı kapat ve "gazete yayında" e-postalarını gönder (sayfayı bekletmeden).
    if (issue.status === "open") after(() => runNotifications({ issueId: issue.id }).catch(console.error));

    const [data, social] = await Promise.all([
      getNewspaperData(issue, issue.group.name),
      getSocialData(issue.id, user.id, isAdmin),
    ]);
    const template = templateFromSlug(query.gorunum) ?? issue.template;

    return (
      <main className="px-3 py-8 sm:px-6 sm:py-10 print:p-0">
        <NewspaperToolbar
          basePath={`/sayi/${issue.id}`}
          template={template}
          back={backToGroup}
          studioHref={isAdmin ? studioHref : undefined}
        />
        {data.stats.answers || data.stats.votes ? (
          <SocialProvider initial={social}>
            <Newspaper data={data} template={template} design={parseDesign(issue.design)} locale={locale} />
          </SocialProvider>
        ) : (
          <Container size="sm" as="div">
            <EmptyState emoji="😴" title={t("Bu sayıya yanıt gelmedi", "No answers in this issue")}>
              {t(
                "Süre doldu.",
                "The deadline passed.",
              )}
            </EmptyState>
          </Container>
        )}
      </main>
    );
  }

  // ── Taslak (yöneticiler ve editörler görür, sadece yöneticiler düzenler) ──
  if (status === "draft") {
    const questions = await getIssueQuestions(issue.id, locale);
    return (
      <Container size="sm" className="space-y-6">
        <Link href={backToGroup.href} className="text-sm font-bold text-ink-soft hover:text-ink">
          ← {backToGroup.label}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-4xl font-semibold">{issueLabel(issue, t)}</h1>
          <Badge tone="mustard">{t("Taslak", "Draft")}</Badge>
        </div>
        <Card className="space-y-5">
          <p className="flex flex-wrap items-center gap-2 font-semibold text-ink-soft">
            <CalendarClock className="size-4" aria-hidden="true" /> {t("Son teslim", "Deadline")}: <LocalDateTime iso={issue.deadline_at} className="text-ink" />
          </p>
          <p className="font-semibold text-ink-soft">
            {t("Şablon", "Template")}:{" "}
            <span className="text-ink">
              {TEMPLATES[issue.template].emoji} {templateText(issue.template, locale).name}
            </span>
          </p>
          <ol className="space-y-2">
            {questions.map((q, i) => (
              <li key={q.id} className="flex gap-3 rounded-2xl bg-white px-4 py-3 font-semibold">
                <span className="font-hand text-2xl leading-none text-terracotta-deep">{i + 1}.</span>
                <span className="min-w-0 flex-1">
                  {q.question_text}
                  {q.kind !== "text" ? (
                    <span className="ml-2 whitespace-nowrap rounded-full bg-mustard-soft px-2 py-0.5 text-xs font-bold text-mustard-ink">
                      {q.kind === "poll" ? `📊 ${t("Anket", "Poll")}` : `🏆 ${t("Kim daha çok?", "Most likely to…")}`}
                    </span>
                  ) : null}
                  {q.options?.length ? <span className="mt-1 block text-sm font-normal text-ink-soft">{q.options.join(" · ")}</span> : null}
                </span>
              </li>
            ))}
          </ol>
          {isAdmin ? (
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`/sayi/${issue.id}/duzenle`} variant="secondary">
                <PenLine className="size-4" aria-hidden="true" /> {t("Soruları düzenle", "Edit questions")}
              </ButtonLink>
              <ButtonLink href={studioHref} variant="secondary">
                <Palette className="size-4" aria-hidden="true" /> {t("Gazete tasarımı", "Newspaper design")}
              </ButtonLink>
            </div>
          ) : null}
        </Card>
        {isAdmin ? <DraftIssueAdminControls issueId={issue.id} /> : null}
      </Container>
    );
  }

  // ── Açık: yanıt yazma ───────────────────────────────────────────────────
  const [questions, mine, myVotes, writerIds, members, active, bank, usedIds] = await Promise.all([
    getIssueQuestions(issue.id, locale),
    getMyAnswers(issue.id, user.id),
    getMyVotes(issue.id, user.id),
    getParticipantIds(issue.id),
    getMembers(issue.group_id),
    activeMemberIdsOrAll(issue.group_id),
    // Soru ekleme sadece yöneticide: havuz ve daha önce sorulmuş sorular.
    isAdmin ? getQuestionBank(issue.group_id, locale) : [],
    isAdmin ? getUsedQuestionIds(issue.group_id) : [],
  ]);
  const inIssue = questions.map((q) => q.source_question_id).filter((qid): qid is string => !!qid);
  const byQuestion = new Map(mine.map((a) => [a.questionId, a]));
  const writers = members.filter((m) => writerIds.includes(m.user_id));
  const voteMembers = whoCandidates(members, active, writerIds, Object.values(myVotes).map((v) => v?.votedUserId));
  const issueUrl = `${appUrl()}/sayi/${issue.id}`;

  return (
    <Container size="md" className="space-y-8">
      <div>
        <Link href={backToGroup.href} className="text-sm font-bold text-ink-soft hover:text-ink">
          ← {backToGroup.label}
        </Link>
        <h1 className="mt-1 text-4xl font-semibold sm:text-5xl">{issueLabel(issue, t)}</h1>
      </div>

      <Card className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <p className="text-sm font-extrabold uppercase tracking-widest text-ink-soft">{t("Son teslim", "Deadline")}</p>
          <p className="font-display text-xl font-semibold">
            <LocalDateTime iso={issue.deadline_at} />
          </p>
          <p className="font-bold text-terracotta-deep">
            <Countdown iso={issue.deadline_at} serverNow={now} />
          </p>
        </div>
        <div className="space-y-1.5">
          <p className="text-sm font-extrabold uppercase tracking-widest text-ink-soft">{t("Yazanlar", "Written so far")}</p>
          <p className="font-display text-xl font-semibold">
            {writers.length}/{members.length} {t("kişi", "people")}
          </p>
          {writers.length ? (
            <AvatarStack size="xs" people={writers.map((w) => ({ name: w.profiles?.display_name ?? t("Arkadaş", "Friend"), src: w.profiles?.avatar_url }))} />
          ) : (
            <p className="text-sm text-ink-soft">{t("Henüz kimse yazmadı.", "Nobody has written yet.")}</p>
          )}
        </div>
        <div className="space-y-2 border-t border-line pt-4 sm:col-span-2">
          <p className="text-sm font-bold text-ink-soft">
            {t(
              "Bu linki gruba gönder, herkes doğrudan bu sayıya gelsin:",
              "Post this link in the group chat so everyone comes straight to this issue:",
            )}
          </p>
          <ShareButtons
            url={issueUrl}
            message={t(
              `${issue.group.name} grubunun yeni sayısı açık. Yanıtını yazmayı unutma:`,
              `A new issue of ${issue.group.name} is open. Don't forget to write your answers:`,
            )}
            size="sm"
          />
        </div>
      </Card>

      <p className="rounded-2xl bg-mustard-soft px-5 py-4 font-semibold text-mustard-ink">
        {t("Yanıtlar gazete yayımlanana kadar gizli kalır.", "Answers stay hidden until the newspaper is published.")}
      </p>

      <AnswerForm
        questions={questions.map((q) => ({
          id: q.id,
          text: q.question_text,
          kind: q.kind,
          options: q.options,
          body: byQuestion.get(q.id)?.body ?? "",
          media: byQuestion.get(q.id)?.media ?? [],
          vote: myVotes[q.id] ?? null,
        }))}
        members={voteMembers.map((m) => ({
          id: m.user_id,
          name: m.profiles?.display_name ?? t("Arkadaş", "Friend"),
          avatarUrl: m.profiles?.avatar_url ?? null,
        }))}
      />

      {isAdmin ? (
        <Card className="space-y-4">
          <SectionTitle className="text-xl sm:text-xl">{t("Yönetici araçları", "Admin tools")}</SectionTitle>
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-sand/60 p-4">
            <p className="min-w-0 flex-1 text-sm text-ink-soft">
              {t(
                "Gazetenin görünümünü yayından önce ayarla.",
                "Set up the newspaper's look before it's published.",
              )}
            </p>
            <ButtonLink href={studioHref} size="sm">
              <Palette className="size-4" aria-hidden="true" /> {t("Gazete tasarımı", "Newspaper design")}
            </ButtonLink>
          </div>
          <AddIssueQuestion
            issueId={issue.id}
            count={questions.length}
            bank={bank}
            usedIds={usedIds.filter((qid) => !inIssue.includes(qid))}
            inIssueIds={inIssue}
          />
          <OpenIssueAdminControls issueId={issue.id} deadlineAt={issue.deadline_at} />
        </Card>
      ) : null}
    </Container>
  );
}
