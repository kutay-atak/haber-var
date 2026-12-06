import "server-only";
import { translator, type Locale } from "@/lib/i18n";

// E-posta istemcileri modern CSS'i desteklemez; bu yüzden tablo tabanlı,
// satır içi stilli, sade bir şablon kullanıyoruz.

const C = {
  cream: "#fff8f0",
  paper: "#fffdf9",
  ink: "#3d405b",
  soft: "#64677f",
  line: "#ecdccb",
  button: "#b4523a",
  mustard: "#fcf0d9",
};

function escape(text: string) {
  return text.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

interface EmailContent {
  preheader: string;
  heading: string;
  paragraphs: string[];
  list?: string[];
  cta: { label: string; url: string };
  footer: string;
}

export function renderEmail(content: EmailContent, locale: Locale = "tr"): { html: string; text: string } {
  const paragraphs = content.paragraphs
    .map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${C.ink};">${escape(p)}</p>`)
    .join("");
  const list = content.list?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px;background:${C.mustard};border-radius:14px;">
        <tr><td style="padding:16px 20px;">
          ${content.list
            .map(
              (item, i) =>
                `<p style="margin:${i ? "10px" : "0"} 0 0;font-size:15px;line-height:1.5;color:${C.ink};"><strong style="color:${C.button};">${i + 1}.</strong> ${escape(item)}</p>`,
            )
            .join("")}
        </td></tr>
      </table>`
    : "";

  const html = `<!doctype html>
<html lang="${locale}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(content.heading)}</title></head>
<body style="margin:0;padding:0;background:${C.cream};">
  <span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden;">${escape(content.preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.cream};">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
        <tr><td style="padding:0 8px 18px;font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:bold;color:${C.ink};">
          📰 Haber <span style="color:${C.button};">Var</span>
        </td></tr>
        <tr><td style="background:${C.paper};border:1px solid ${C.line};border-radius:24px;padding:32px 28px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
          <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:${C.ink};">${escape(content.heading)}</h1>
          ${paragraphs}
          ${list}
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px;">
            <tr><td style="border-radius:999px;background:${C.button};">
              <a href="${escape(content.cta.url)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px;">${escape(content.cta.label)}</a>
            </td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:18px 12px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:${C.soft};text-align:center;">
          ${escape(content.footer)}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    content.heading,
    "",
    content.paragraphs.join("\n\n"),
    ...(content.list?.length ? ["", ...content.list.map((item, i) => `${i + 1}. ${item}`)] : []),
    "",
    `${content.cta.label}: ${content.cta.url}`,
    "",
    "—",
    content.footer,
  ].join("\n");

  return { html, text };
}

interface IssueEmailContext {
  name: string;
  groupName: string;
  issueLabel: string;
  issueUrl: string;
  profileUrl: string;
  locale: Locale;
}

const footer = (ctx: IssueEmailContext) =>
  translator(ctx.locale)(
    `Bu e-postayı "${ctx.groupName}" grubunun üyesi olduğun için aldın. Bildirim ayarlarını buradan değiştirebilirsin: ${ctx.profileUrl}`,
    `You're getting this email because you're a member of "${ctx.groupName}". You can change your notification settings here: ${ctx.profileUrl}`,
  );

/** active: son 3 sayının birinde yazmış ya da oy vermiş (bkz. lib/activity.ts). Değilse "hayatta mısın?" diye sorar. */
export function issueOpenEmail(ctx: IssueEmailContext & { deadline: string; questions: string[]; active?: boolean }) {
  const t = translator(ctx.locale);
  const away = ctx.active === false;
  return {
    subject: away
      ? t(`${ctx.groupName}: hayatta mısın? ${ctx.issueLabel} başladı`, `${ctx.groupName}: still alive? ${ctx.issueLabel} has started`)
      : t(`${ctx.groupName}: ${ctx.issueLabel} başladı`, `${ctx.groupName}: ${ctx.issueLabel} has started`),
    ...renderEmail(
      {
        preheader: t(`Son teslim: ${ctx.deadline}.`, `Deadline: ${ctx.deadline}.`),
        heading: away
          ? t(`Hayatta mısın, ${ctx.name}?`, `Still alive, ${ctx.name}?`)
          : t(`Yeni sayı başladı, ${ctx.name}`, `A new issue has started, ${ctx.name}`),
        paragraphs: [
          ...(away
            ? [
                t(
                  "Bir süredir yazmıyorsun; son üç sayıda senden haber alamadık. Tek satır ya da bir fotoğraf bile yeter.",
                  "You haven't written in a while; we haven't heard from you in the last three issues. One line or a single photo is enough.",
                ),
              ]
            : []),
          t(`"${ctx.groupName}" grubunda ${ctx.issueLabel} için sorular hazır.`, `The questions for ${ctx.issueLabel} in "${ctx.groupName}" are ready.`),
          t(`Son teslim: ${ctx.deadline}.`, `Deadline: ${ctx.deadline}.`),
          t("Bu sayının soruları:", "This issue's questions:"),
        ],
        list: ctx.questions,
        cta: { label: t("Yanıtlamaya başla", "Start answering"), url: ctx.issueUrl },
        footer: footer(ctx),
      },
      ctx.locale,
    ),
  };
}

/**
 * Herkese gider; yazmış olana "henüz yazmadın" denmez. Son 3 sayıda da yazmamış olana
 * (active === false) "hayatta mısın?" diye sorulur.
 */
export function reminderEmail(ctx: IssueEmailContext & { deadline: string; timeLeft: string; wrote: boolean; active?: boolean }) {
  const t = translator(ctx.locale);
  const away = !ctx.wrote && ctx.active === false;
  return {
    subject: away
      ? t(`${ctx.groupName}: hayatta mısın? Son ${ctx.timeLeft}`, `${ctx.groupName}: still alive? ${ctx.timeLeft} left`)
      : t(`${ctx.groupName}: son ${ctx.timeLeft}`, `${ctx.groupName}: ${ctx.timeLeft} left`),
    ...renderEmail(
      {
        preheader: t(`Gazete ${ctx.deadline} tarihinde yayımlanacak.`, `The newspaper will be published on ${ctx.deadline}.`),
        heading: ctx.wrote
          ? t(`Son ${ctx.timeLeft}, ${ctx.name}`, `${ctx.timeLeft} left, ${ctx.name}`)
          : away
            ? t(`Hâlâ hayatta mısın, ${ctx.name}?`, `Still alive, ${ctx.name}?`)
            : t(`Henüz yazmadın, ${ctx.name}`, `You haven't written yet, ${ctx.name}`),
        paragraphs: [
          ...(away
            ? [
                t(
                  "Son üç sayıda yoktun, bu sayıda da henüz yazmadın. Grup senden haber bekliyor; tek satır yeter.",
                  "You missed the last three issues and haven't written in this one yet. The group wants to hear from you; one line is enough.",
                ),
              ]
            : []),
          t(
            `"${ctx.groupName}" grubunun gazetesi ${ctx.deadline} tarihinde yayımlanacak.`,
            `The "${ctx.groupName}" newspaper will be published on ${ctx.deadline}.`,
          ),
          ...(ctx.wrote
            ? [t("Yanıtların kayıtlı; süre bitene kadar değiştirebilirsin.", "Your answers are saved; you can change them until the deadline.")]
            : []),
        ],
        cta: { label: ctx.wrote ? t("Yanıtlarına bak", "See your answers") : t("Yanıtla", "Answer"), url: ctx.issueUrl },
        footer: footer(ctx),
      },
      ctx.locale,
    ),
  };
}

export function publishedEmail(ctx: IssueEmailContext & { stats: string }) {
  const t = translator(ctx.locale);
  return {
    subject: t(`${ctx.groupName}: ${ctx.issueLabel} yayında`, `${ctx.groupName}: ${ctx.issueLabel} is out`),
    ...renderEmail(
      {
        preheader: ctx.stats,
        heading: t("Gazete yayında", "The newspaper is out"),
        paragraphs: [
          t(`"${ctx.groupName}" grubunun ${ctx.issueLabel} yayımlandı.`, `${ctx.issueLabel} of "${ctx.groupName}" has been published.`),
          ctx.stats,
        ],
        cta: { label: t("Gazeteyi oku", "Read the newspaper"), url: ctx.issueUrl },
        footer: footer(ctx),
      },
      ctx.locale,
    ),
  };
}
