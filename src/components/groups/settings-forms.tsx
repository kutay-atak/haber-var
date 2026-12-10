"use client";

import { UserMinus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { deleteGroup, removeMember, setAppTheme, setMemberRole, updateGroup } from "@/actions/groups";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { APP_THEMES, type AppTheme, isThemeChoice, type ThemeChoice } from "@/lib/theme";
import type { Group, Member, MemberRole } from "@/lib/types";
import { useT } from "@/components/i18n";

export function GroupSettingsForm({ group }: { group: Group }) {
  const [state, action] = useActionState(updateGroup.bind(null, group.id), {});
  const t = useT();
  return (
    <form action={action} className="space-y-5">
      <Field label={t("Grubun adı", "Group name")} htmlFor="name">
        <Input id="name" name="name" required maxLength={60} defaultValue={group.name} />
      </Field>
      <Field label={t("Açıklama", "Description")} htmlFor="description">
        <Textarea id="description" name="description" maxLength={280} rows={3} defaultValue={group.description ?? ""} />
      </Field>
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      {state.success ? <Alert tone="success">{state.success}</Alert> : null}
      <SubmitButton pendingText={t("Kaydediliyor…", "Saving…")}>{t("Kaydet", "Save")}</SubmitButton>
    </form>
  );
}

export function MemberManager({
  groupId,
  members,
  myId,
  inactiveIds = [],
}: {
  groupId: string;
  members: Member[];
  myId: string;
  /** Son 3 yayımlanmış sayıda ne yazan ne oy veren üyeler. */
  inactiveIds?: string[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const t = useT();

  function run(task: () => Promise<{ ok: boolean; error?: string }>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setError(null);
    startTransition(async () => {
      const result = await task();
      if (!result.ok) setError(result.error ?? t("Bir şeyler ters gitti.", "Something went wrong."));
    });
  }

  return (
    <div className="space-y-3">
      {error ? <Alert tone="error">{error}</Alert> : null}
      <p className="rounded-2xl bg-sand/60 px-4 py-3 text-sm text-ink-soft">
        <strong className="text-ink">{t("Editör", "Editor")}:</strong>{" "}
        {t(
          "sıradaki sayı için soru önerebilir (havuzdan ya da kendi sorusu). Sayıyı yöneticiler başlatır.",
          "can suggest questions for the next issue (from the pool or their own). Admins still start the issue.",
        )}{" "}
        <strong className="text-ink">{t("Yönetici", "Admin")}:</strong>{" "}
        {t("grubu, sayıları ve tasarımı yönetir.", "manages the group, issues and design.")}
      </p>
      <ul className="divide-y divide-line">
        {members.map((m) => {
          const name = m.profiles?.display_name ?? t("Arkadaş", "Friend");
          const isMe = m.user_id === myId;
          return (
            <li key={m.user_id} className="flex flex-wrap items-center gap-3 py-3">
              <Avatar name={name} src={m.profiles?.avatar_url} size="sm" />
              <span className="min-w-[9rem] flex-1 truncate font-semibold">
                {name}
                {isMe ? <span className="text-ink-soft"> ({t("sen", "you")})</span> : null}
              </span>
              {m.role === "admin" ? <Badge tone="sky">{t("Yönetici", "Admin")}</Badge> : null}
              {m.role === "editor" ? <Badge tone="sage">{t("Editör", "Editor")}</Badge> : null}
              {inactiveIds.includes(m.user_id) ? (
                <Badge tone="neutral">{t("Son 3 sayıda yok", "Missed the last 3 issues")}</Badge>
              ) : null}
              <div className="flex items-center gap-1">
                <select
                  value={m.role}
                  disabled={pending}
                  aria-label={t(`${name} için rol`, `Role for ${name}`)}
                  onChange={(e) => run(() => setMemberRole(groupId, m.user_id, e.target.value as MemberRole))}
                  className="min-h-9 rounded-full border-2 border-line bg-white px-3 text-sm font-bold text-ink focus:border-terracotta focus:outline-none"
                >
                  <option value="member">{t("Üye", "Member")}</option>
                  <option value="editor">{t("Editör", "Editor")}</option>
                  <option value="admin">{t("Yönetici", "Admin")}</option>
                </select>
                {!isMe ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    className="text-[#8e2a20]"
                    onClick={() => run(() => removeMember(groupId, m.user_id), t(`${name} gruptan çıkarılsın mı?`, `Remove ${name} from the group?`))}
                  >
                    <UserMinus className="size-4" aria-hidden="true" /> {t("Çıkar", "Remove")}
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Uygulama teması: grubun tüm üyeleri uygulamayı temanın renkleri ve süsleriyle görür. autoToday:
 * Otomatik seçiliyken bugün açık olan tema (sunucu hesaplar).
 */
export function AppThemeSelect({
  groupId,
  initial,
  autoToday,
}: {
  groupId: string;
  initial: ThemeChoice;
  autoToday: AppTheme | null;
}) {
  const t = useT();
  const router = useRouter();
  const [choice, setChoice] = useState<ThemeChoice>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  const names: Record<AppTheme, string> = {
    newyear: `🎄 ${t("Yılbaşı", "New Year")}`,
    valentine: `💘 ${t("Sevgililer Günü", "Valentine's Day")}`,
    celebration: `🎉 ${t("Kutlama", "Celebration")}`,
    halloween: `🎃 ${t("Cadılar Bayramı", "Halloween")}`,
  };
  const options: { value: ThemeChoice; label: string }[] = [
    { value: "auto", label: `🗓️ ${t("Otomatik (tarihe göre)", "Automatic (by date)")}` },
    { value: "none", label: t("Yok (normal görünüm)", "None (standard look)") },
    ...APP_THEMES.map((theme) => ({ value: theme, label: names[theme] })),
  ];
  const today = autoToday ? names[autoToday] : null;

  function choose(next: ThemeChoice) {
    const previous = choice;
    setChoice(next);
    setError(null);
    startSaving(async () => {
      const result = await setAppTheme(groupId, next);
      if (!result.ok) {
        setChoice(previous);
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-soft">
        {t(
          "Tema grubun tüm üyelerinin uygulamasını süsler: renkler, üst çubuk, logo ve uygulama her açıldığında 5 saniye süzülen süsler. Gazete ve PDF'i değişmez.",
          "The theme decorates the app for everyone in the group: colors, the top bar, the logo and decorations that float for 5 seconds each time the app opens. The newspaper and its PDF stay the same.",
        )}
      </p>
      <label className="block max-w-xs space-y-1.5">
        <span className="text-sm font-bold">{t("Tema", "Theme")}</span>
        <select
          value={choice}
          disabled={saving}
          onChange={(e) => choose(isThemeChoice(e.target.value) ? e.target.value : "auto")}
          className="min-h-11 w-full cursor-pointer rounded-xl border-2 border-line bg-white px-3 font-semibold text-ink focus:border-terracotta focus:outline-none focus:ring-4 focus:ring-terracotta/15 disabled:opacity-60"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {choice === "auto" ? (
        <p className="text-sm font-semibold">
          {today ? t(`Şu an: ${today}`, `Right now: ${today}`) : t("Şu an tema yok.", "No theme right now.")}
        </p>
      ) : null}
      <p className="text-xs text-ink-soft">
        {t(
          "Otomatik seçiliyken tema tarihine göre kendiliğinden açılıp kapanır: Yılbaşı 1 Aralık–3 Ocak, Sevgililer Günü 7–15 Şubat, Cadılar Bayramı 24 Ekim–1 Kasım, Kutlama da grubun kuruluş yıl dönümü civarında. Bir temayı kendin seçersen tarih ne olursa olsun açık kalır.",
          "On Automatic, the theme turns itself on and off by date: New Year from 1 December to 3 January, Valentine's Day from 7 to 15 February, Halloween from 24 October to 1 November, and Celebration around the group's anniversary. If you pick a theme yourself, it stays on whatever the date.",
        )}
      </p>
      <p className="text-xs text-ink-soft">
        {t(
          "Bu ayarı grubu kuran kişi olarak yalnızca sen görürsün; diğer yöneticiler göremez.",
          "Only you see this setting, because you created the group; other admins don't.",
        )}
      </p>
      {error ? <Alert tone="error">{error}</Alert> : null}
    </div>
  );
}

export function DeleteGroupForm({ groupId, groupName }: { groupId: string; groupName: string }) {
  const [state, action] = useActionState(deleteGroup.bind(null, groupId), {});
  const t = useT();
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-ink-soft">
        {t(
          "Grup; tüm sayılar, yanıtlar, fotoğraflar ve videolarla birlikte kalıcı olarak silinir. Bu işlem geri alınamaz.",
          "The group is deleted permanently, along with all its issues, answers, photos and videos. This can't be undone.",
        )}
      </p>
      <Field
        label={
          <>
            {t("Onaylamak için grubun adını yaz:", "Type the group name to confirm:")} <strong>{groupName}</strong>
          </>
        }
        htmlFor="confirm"
      >
        <Input id="confirm" name="confirm" autoComplete="off" required />
      </Field>
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      <SubmitButton
        variant="danger"
        pendingText={t("Siliniyor…", "Deleting…")}
        confirmMessage={t("Son kez soruyorum: grup silinsin mi?", "Last chance: delete the group?")}
      >
        {t("Grubu kalıcı olarak sil", "Delete group permanently")}
      </SubmitButton>
    </form>
  );
}
