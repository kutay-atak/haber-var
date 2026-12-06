// New-issue and reminder emails: "still alive?" goes only to members who missed the last three issues.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { issueOpenEmail, reminderEmail } from "@/lib/email/templates";

const ctx = (locale = "tr") => ({
  locale,
  name: "Can",
  groupName: "Kuzenler",
  issueLabel: "12. sayı",
  issueUrl: "https://example.test/sayi/1",
  profileUrl: "https://example.test/profil",
  deadline: "20 Aralık 20:00",
});

describe("new-issue email", () => {
  test("active members get the usual email", () => {
    const email = issueOpenEmail({ ...ctx(), questions: ["Soru 1"], active: true });
    assert.equal(email.subject, "Kuzenler: 12. sayı başladı");
    assert.match(email.text, /Yeni sayı başladı, Can/);
    assert.doesNotMatch(email.text, /Hayatta mısın/);
  });

  test("members who missed the last three issues are asked if they are still alive, with the questions", () => {
    const email = issueOpenEmail({ ...ctx(), questions: ["Soru 1"], active: false });
    assert.equal(email.subject, "Kuzenler: hayatta mısın? 12. sayı başladı");
    assert.match(email.text, /Hayatta mısın, Can\?/);
    assert.match(email.text, /Son üç sayı sensiz çıktı\./);
    assert.doesNotMatch(email.text, /yeter|lütfen|bekliyor/i, "no pleading");
    assert.match(email.text, /Soru 1/);
    assert.match(email.html, /Hayatta mısın, Can\?/);
  });

  test("activity unknown means the usual email", () => {
    assert.doesNotMatch(issueOpenEmail({ ...ctx(), questions: [] }).text, /Hayatta mısın/);
  });

  test("English", () => {
    const email = issueOpenEmail({ ...ctx("en"), questions: [], active: false });
    assert.equal(email.subject, "Kuzenler: still alive? 12. sayı has started");
    assert.match(email.text, /Still alive, Can\?/);
  });
});

describe("reminder email", () => {
  const reminder = (wrote, active, locale) => reminderEmail({ ...ctx(locale), timeLeft: "1 gün", wrote, active });

  test("someone who already wrote in this issue gets the 'answers saved' version, even if they were away before", () => {
    const email = reminder(true, false);
    assert.match(email.text, /Son 1 gün, Can/);
    assert.doesNotMatch(email.text, /hayatta/i);
  });

  test("an active member who hasn't written yet gets the gentle version", () => {
    const email = reminder(false, true);
    assert.match(email.text, /Henüz yazmadın, Can/);
    assert.equal(email.subject, "Kuzenler: son 1 gün");
  });

  test("an inactive member who hasn't written gets the 'still alive?' version", () => {
    const email = reminder(false, false);
    assert.equal(email.subject, "Kuzenler: hayatta mısın? Son 1 gün");
    assert.match(email.text, /Hâlâ hayatta mısın, Can\?/);
    assert.match(email.text, /Bu sayı da sensiz çıkmak üzere\./);
    assert.doesNotMatch(email.text, /yeter|lütfen|bekliyor/i, "no pleading");
  });
});
