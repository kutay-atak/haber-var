import type { Locale } from "@/lib/i18n";
import type { NewsMedia, NewsPerson, NewspaperData } from "@/lib/newspaper";
import { bankText } from "@/lib/question-bank";

// /sablonlar sayfasındaki örnek gazete. Görseller public/demo klasöründe.

const ayse: NewsPerson = { id: "ayse", name: "Ayşe Yılmaz", avatarUrl: null };
const mehmet: NewsPerson = { id: "mehmet", name: "Mehmet Kaya", avatarUrl: null };
const zeynep: NewsPerson = { id: "zeynep", name: "Zeynep Arslan", avatarUrl: null };
const can: NewsPerson = { id: "can", name: "Can Demir", avatarUrl: null };

const photo = (id: string, file: string): NewsMedia => ({
  id,
  kind: "image",
  src: `/demo/${file}`,
  width: 1200,
  height: 900,
});

export const DEMO_NEWSPAPER: NewspaperData = {
  groupName: "Kuzenler Şubesi",
  issueNumber: 7,
  issueTitle: "Sonbahar sayısı",
  publishedAt: "2026-10-25T17:00:00.000Z",
  contributors: [ayse, mehmet, zeynep, can],
  stats: { answers: 10, photos: 4, videos: 1, audios: 1, votes: 8 },
  questions: [
    {
      id: "q1",
      text: "Bu ay seni en çok ne güldürdü?",
      answers: [
        {
          id: "a1",
          author: ayse,
          body: "Komşunun kedisi balkonumu kendi evi sandı. Geçen gün eve geldim, koltuğumda uyuyordu ve bana \"sen kimsin\" der gibi baktı.\n\nArtık ondan kira almayı düşünüyorum. Ödemeyi mırlayarak yapıyor.",
          media: [photo("m1", "kedi.svg")],
        },
        {
          id: "a2",
          author: mehmet,
          body: "Annem WhatsApp'ta sesli mesajı keşfetti. Artık her sabah 4 dakikalık hava durumu raporları alıyorum. Dün \"İzmir'de hava güzel, sizde nasıl?\" diye sordu. Aynı şehirde yaşıyoruz.",
          media: [],
        },
        {
          id: "a3",
          author: zeynep,
          body: "İngilizlerin özür dileme yarışı. Biri ayağıma bastı, ikimiz de \"sorry\" dedik. Sonra ikimiz de bir kez daha \"sorry\" dedik. Dört tur sürdü, berabere bitti.",
          media: [],
        },
      ],
    },
    {
      id: "q2",
      text: "Şu an pencerenden ne görüyorsun? Bir fotoğrafını çek.",
      answers: [
        {
          id: "a4",
          author: can,
          body: "Karşı apartmanın çatısında bir martı ailesi yaşıyor. Ankara'da ne aradıklarını bilmiyorum, onlar da bilmiyor gibi.",
          media: [photo("m2", "manzara.svg")],
        },
        {
          id: "a5",
          author: mehmet,
          body: "Kordon'da akşamüstü. Hepinizi bekliyoruz, çaylar benden.",
          media: [photo("m3", "deniz.svg"), { id: "m6", kind: "audio", src: null, width: null, height: null, duration: 38 }],
        },
      ],
    },
    {
      id: "q3",
      text: "Bize kısa bir video gönder: Bugün neler yapıyorsun?",
      answers: [
        {
          id: "a6",
          author: ayse,
          body: "Annemin tarifiyle mercimek çorbası denemesi. Sonuç: renk tuttu, tat hâlâ tartışmalı 😅",
          media: [{ id: "m4", kind: "video", src: null, poster: "/demo/video-kapak.svg", width: 1200, height: 900 }],
        },
        {
          id: "a7",
          author: can,
          body: "Bugün ilk kez 10 kilometre koştum! Video çekecek hâlim kalmadı, onun yerine bu kahveyi kabul edin.",
          media: [photo("m5", "kahve.svg")],
        },
      ],
    },
    {
      id: "q4",
      text: "Bir sonraki buluşmamızda ne yapmak isterdin?",
      answers: [
        {
          id: "a8",
          author: zeynep,
          body: "Bayramda hep birlikte Bozcaada'ya gidelim. Ben bisikletleri kiralarım, Can rotayı çizer, Mehmet balık pişirir, Ayşe de fotoğrafları çeker. İş bölümü tamam.",
          media: [],
        },
        {
          id: "a9",
          author: mehmet,
          body: "Zeynep'e katılıyorum ama balık işini Can'a devrediyorum. Geçen sefer olanları hepimiz hatırlıyoruz.",
          media: [],
        },
        {
          id: "a10",
          author: ayse,
          body: "Bozcaada olur! Bu sefer fotoğraf makinesi değil, sadece kendimi getireceğim. Söz.",
          media: [],
        },
      ],
    },
    {
      id: "q5",
      text: "Bir sonraki buluşmamız nerede olsun?",
      kind: "poll",
      askedBy: zeynep,
      answers: [],
      vote: {
        kind: "poll",
        total: 4,
        options: [
          { label: "Birinin evinde", votes: 1, voters: [can] },
          { label: "Bir restoranda", votes: 0, voters: [] },
          { label: "Doğada", votes: 2, voters: [ayse, zeynep] },
          { label: "Başka bir şehirde", votes: 1, voters: [mehmet] },
        ],
      },
    },
    {
      id: "q6",
      text: "Kim en çok geç kalır?",
      kind: "who",
      answers: [],
      vote: {
        kind: "who",
        total: 4,
        options: [
          { label: can.name, votes: 2, voters: [], person: can },
          { label: mehmet.name, votes: 1, voters: [], person: mehmet },
          { label: ayse.name, votes: 1, voters: [], person: ayse },
        ],
      },
    },
  ],
};

// Diğer dillerde aynı örnek sayı. Sorular ve anket seçenekleri havuzdan çevrilir (question-bank.ts).
const TRANSLATIONS: Record<Exclude<Locale, "tr">, { groupName: string; issueTitle: string; answers: Record<string, string> }> = {
  en: {
    groupName: "The Cousins Club",
    issueTitle: "The autumn issue",
    answers: {
      a1: "The neighbour's cat has decided my balcony is its home. The other day I came back and it was asleep on my sofa, looking at me as if to say \"who are you?\"\n\nI'm thinking of charging it rent. It pays in purrs.",
      a2: "My mum has discovered voice messages on WhatsApp. Now I get a 4-minute weather report every morning. Yesterday she asked \"The weather's lovely in İzmir, how is it where you are?\" We live in the same city.",
      a3: "The great British apology contest. Someone stepped on my foot and we both said \"sorry\". Then we both said \"sorry\" again. It went on for four rounds and ended in a draw.",
      a4: "A family of seagulls lives on the roof across the street. I have no idea what they're doing in Ankara, and neither do they, by the look of it.",
      a5: "Early evening on the Kordon. We're waiting for you all, the tea's on me.",
      a6: "Attempting lentil soup with my mum's recipe. Verdict: the colour is right, the taste is still up for debate 😅",
      a7: "I ran 10 kilometres for the first time today! I had no energy left to film a video, so please accept this coffee instead.",
      a8: "Let's all go to Bozcaada for the holiday. I'll rent the bikes, Can plans the route, Mehmet cooks the fish and Ayşe takes the photos. Jobs sorted.",
      a9: "I'm with Zeynep, but I'm handing the fish over to Can. We all remember what happened last time.",
      a10: "Bozcaada it is! This time I'm not bringing a camera, just myself. Promise.",
    },
  },
  nl: {
    groupName: "Club van Neven en Nichten",
    issueTitle: "De herfsteditie",
    answers: {
      a1: "De kat van de buren heeft besloten dat mijn balkon haar huis is. Laatst kwam ik thuis en lag ze op mijn bank te slapen. Ze keek me aan alsof ze wilde zeggen: \"wie ben jij?\"\n\nIk denk erover om huur te vragen. Ze betaalt in gespin.",
      a2: "Mijn moeder heeft spraakberichten op WhatsApp ontdekt. Nu krijg ik elke ochtend een weerbericht van 4 minuten. Gisteren vroeg ze: \"In İzmir is het heerlijk weer, hoe is het bij jou?\" We wonen in dezelfde stad.",
      a3: "De grote Britse sorrywedstrijd. Iemand stond op mijn voet en we zeiden allebei \"sorry\". Daarna zeiden we allebei nog een keer \"sorry\". Het duurde vier rondes en eindigde onbeslist.",
      a4: "Op het dak aan de overkant woont een meeuwenfamilie. Geen idee wat ze in Ankara doen, en zo te zien weten ze het zelf ook niet.",
      a5: "Vroeg in de avond aan de Kordon. We wachten op jullie, de thee is van mij.",
      a6: "Linzensoep maken met het recept van mijn moeder. Oordeel: de kleur klopt, over de smaak valt nog te twisten 😅",
      a7: "Vandaag voor het eerst 10 kilometer gerend! Ik had geen energie meer om een video te maken, dus neem genoegen met deze koffie.",
      a8: "Laten we in de vakantie met z'n allen naar Bozcaada gaan. Ik huur de fietsen, Can stippelt de route uit, Mehmet bakt de vis en Ayşe maakt de foto's. Taken verdeeld.",
      a9: "Ik ben het met Zeynep eens, maar de vis laat ik aan Can over. We weten allemaal nog wat er de vorige keer gebeurde.",
      a10: "Bozcaada wordt het! Deze keer neem ik geen camera mee, alleen mezelf. Beloofd.",
    },
  },
  fr: {
    groupName: "Le Club des Cousins",
    issueTitle: "Le numéro d'automne",
    answers: {
      a1: "Le chat des voisins a décidé que mon balcon était chez lui. L'autre jour, en rentrant, je l'ai trouvé endormi sur mon canapé. Il m'a regardé avec l'air de dire «\u00a0t'es qui, toi\u00a0?\u00a0»\n\nJe pense à lui faire payer un loyer. Il paie en ronronnements.",
      a2: "Ma mère a découvert les messages vocaux sur WhatsApp. Maintenant, je reçois chaque matin un bulletin météo de 4 minutes. Hier, elle m'a demandé\u00a0: «\u00a0Il fait beau à İzmir, et chez toi\u00a0?\u00a0» On habite dans la même ville.",
      a3: "Le grand concours d'excuses à l'anglaise. Quelqu'un m'a marché sur le pied et on a tous les deux dit «\u00a0sorry\u00a0». Puis on a encore dit «\u00a0sorry\u00a0» tous les deux. Ça a duré quatre manches et ça s'est terminé sur un match nul.",
      a4: "Une famille de mouettes vit sur le toit d'en face. Aucune idée de ce qu'elles font à Ankara, et à les voir, elles non plus.",
      a5: "Fin d'après-midi sur le Kordon. On vous attend tous, le thé est pour moi.",
      a6: "Essai de soupe de lentilles avec la recette de ma mère. Verdict\u00a0: la couleur est bonne, le goût reste à débattre 😅",
      a7: "Aujourd'hui, j'ai couru 10 kilomètres pour la première fois\u00a0! Plus assez d'énergie pour filmer une vidéo, alors contentez-vous de ce café.",
      a8: "Allons tous à Bozcaada pendant les vacances. Je loue les vélos, Can trace l'itinéraire, Mehmet cuisine le poisson et Ayşe prend les photos. Tout est réparti.",
      a9: "Je suis d'accord avec Zeynep, mais je laisse le poisson à Can. On se souvient tous de ce qui s'est passé la dernière fois.",
      a10: "Va pour Bozcaada\u00a0! Cette fois, je n'apporte pas d'appareil photo, juste moi-même. Promis.",
    },
  },
};

export function demoNewspaper(locale: Locale): NewspaperData {
  if (locale === "tr") return DEMO_NEWSPAPER;
  const { groupName, issueTitle, answers } = TRANSLATIONS[locale];
  return {
    ...DEMO_NEWSPAPER,
    groupName,
    issueTitle,
    questions: DEMO_NEWSPAPER.questions.map((q) => ({
      ...q,
      text: bankText("question", q.text, locale),
      answers: q.answers.map((a) => ({ ...a, body: answers[a.id] ?? a.body })),
      vote:
        q.vote?.kind === "poll"
          ? { ...q.vote, options: q.vote.options.map((o) => ({ ...o, label: bankText("option", o.label, locale) })) }
          : q.vote,
    })),
  };
}
