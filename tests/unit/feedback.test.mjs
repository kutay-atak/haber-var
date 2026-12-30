// Feedback box: who the email goes to, the daily limits and HTML escaping.
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { deliverFeedback, FEEDBACK_PER_DAY, FEEDBACK_PER_PERSON } from "@/lib/feedback";
import { createAdminClient, db, reset } from "./fakes/supabase-admin.ts";

const today = () => new Date().toISOString().slice(0, 10);
const can = { id: "u-can", name: "Can", email: "can@example.com" };

describe("deliverFeedback", () => {
  let mails;
  const send = async (mail) => (mails.push(mail), true);
  const deliver = (person = can, text = "Merhaba", sender = send) => deliverFeedback(createAdminClient(), person, text, sender);

  beforeEach(() => {
    mails = [];
    process.env.FEEDBACK_EMAIL = "owner@example.com";
    delete process.env.GMAIL_USER;
    reset({ app_secrets: [{ key: "vapid", value: "keep-me" }] });
  });

  test("goes to the owner, and replying reaches the writer", async () => {
    assert.equal(await deliver(), "sent");
    assert.equal(mails[0].to, "owner@example.com");
    assert.equal(mails[0].replyTo, "can@example.com");
    assert.match(mails[0].text, /Merhaba/);
    assert.match(mails[0].text, /Gönderen: Can \(can@example\.com\)/);
  });

  test("falls back to GMAIL_USER, and sends nothing when no address is set", async () => {
    delete process.env.FEEDBACK_EMAIL;
    assert.equal(await deliver(), "failed");
    process.env.GMAIL_USER = "gmail@example.com";
    assert.equal(await deliver(), "sent");
    assert.deepEqual(mails.map((m) => m.to), ["gmail@example.com"]);
  });

  test("HTML in the text or the name is escaped, and a name cannot add mail headers", async () => {
    await deliver({ ...can, name: "Can\r\nBcc: x@example.com <b>" }, '<img src=x onerror="alert(1)">');
    assert.doesNotMatch(mails[0].html, /<img|<b>/);
    assert.match(mails[0].html, /&lt;img/);
    assert.doesNotMatch(mails[0].subject, /[\r\n]/);
  });

  test("one person can only send a few a day; others still can", async () => {
    for (let i = 0; i < FEEDBACK_PER_PERSON; i++) assert.equal(await deliver(), "sent");
    assert.equal(await deliver(), "limit");
    assert.equal(await deliver({ ...can, id: "u-ece" }), "sent");
    assert.equal(mails.length, FEEDBACK_PER_PERSON + 1);
  });

  test("requests sent at the same moment cannot get past the limit", async () => {
    await Promise.all(Array.from({ length: FEEDBACK_PER_PERSON * 3 }, () => deliver()));
    assert.ok(mails.length >= 1 && mails.length <= FEEDBACK_PER_PERSON, `sent ${mails.length}`);
  });

  test("the whole app has a daily limit too", async () => {
    db.app_secrets.push(
      ...Array.from({ length: FEEDBACK_PER_DAY }, (_, i) => ({ key: `feedback:${today()}:${String(i + 1).padStart(3, "0")}`, value: `u${i}` })),
    );
    assert.equal(await deliver(), "limit");
    assert.equal(mails.length, 0);
  });

  test("yesterday's counters are cleaned up; other secrets and the text itself are left alone", async () => {
    db.app_secrets.push({ key: "feedback:2026-01-01:001", value: "u-can" });
    await deliver(can, "gizli metin");
    assert.deepEqual(db.app_secrets, [
      { key: "vapid", value: "keep-me" },
      { key: `feedback:${today()}:001`, value: "u-can" },
    ]);
  });

  test("a mail server error is reported", async () => {
    assert.equal(await deliver(can, "Merhaba", async () => false), "failed");
  });
});
