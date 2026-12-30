/** Sayı e-postalarının türleri; profiles.email_off ve email_log aynı adları kullanır. */
export const EMAIL_KINDS = ["issue_open", "reminder", "published"] as const;
export type EmailKind = (typeof EMAIL_KINDS)[number];

/** Kişinin kapattığı türler gönderilmiş sayılır: "kişi:tür" kümesine eklenir. */
export function skipTurnedOff(sent: Set<string>, people: Array<{ id: string; email_off: string[] | null }>) {
  for (const person of people) for (const kind of person.email_off ?? []) sent.add(`${person.id}:${kind}`);
}
