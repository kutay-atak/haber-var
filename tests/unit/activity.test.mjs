// "Aktif üye" kuralı: yayımlanmış son sayıya eklenmiş bir soru, yanıt ya da oy.
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { activeMemberIds, computeActiveMembers } from "@/lib/activity";
import { reset } from "./fakes/supabase-admin.ts";

const day = (n) => new Date(Date.UTC(2026, 9, n, 10)).toISOString();
// Dört yayımlanmış sayı: her biri bir gün önce başlıyor. Son sayı I4.
const issue = (id, publishedDay) => ({ id, opened_at: day(publishedDay - 1), created_at: day(publishedDay - 2), published_at: day(publishedDay) });
const ISSUES = [issue("I1", 2), issue("I2", 9), issue("I3", 16), issue("I4", 23)];
const member = (user_id, joinedDay = 1) => ({ user_id, joined_at: day(joinedDay) });
const took = (issue_id, user_id) => ({ issue_id, user_id });

describe("computeActiveMembers", () => {
  test("only taking part in the last published issue counts", () => {
    const active = computeActiveMembers([member("yazar"), member("onceki"), member("sessiz")], ISSUES, [took("I4", "yazar"), took("I3", "onceki")]);
    assert.deepEqual([...active], ["yazar"]);
  });

  test("the last issue is picked by publication date, whatever the input order", () => {
    const shuffled = [ISSUES[2], ISSUES[0], ISSUES[3], ISSUES[1]];
    const active = computeActiveMembers([member("a"), member("b")], shuffled, [took("I4", "a"), took("I2", "b")]);
    assert.deepEqual([...active], ["a"]);
  });

  test("someone who joined after the last issue started is active", () => {
    // I4 ayın 22'sinde başladı.
    const active = computeActiveMembers([member("yeni", 23), member("once", 21)], ISSUES, []);
    assert.deepEqual([...active], ["yeni"]);
  });

  test("a group without a published issue treats everyone as active", () => {
    const active = computeActiveMembers([member("a"), member("b")], [], []);
    assert.deepEqual([...active].sort(), ["a", "b"]);
  });

  test("unpublished issues are ignored", () => {
    const draft = { id: "D", opened_at: day(25), created_at: day(25), published_at: null };
    const active = computeActiveMembers([member("a")], [...ISSUES, draft], [took("D", "a")]);
    assert.equal(active.has("a"), false);
  });
});

describe("activeMemberIds (reads the database)", () => {
  beforeEach(() => {
    const row = (i, group_id = "g1") => ({ ...i, group_id, status: "published" });
    reset({
      issues: [
        ...ISSUES.map((i) => row(i)),
        { id: "OPEN", group_id: "g1", status: "open", opened_at: day(24), created_at: day(24), published_at: null },
        row({ id: "OTHER", opened_at: day(25), created_at: day(25), published_at: day(26) }, "g2"),
      ],
      group_members: ["yazar", "bos-taslak", "bosluk", "foto", "oycu", "soran", "onceki", "sessiz", "acik"].map((u) => ({ group_id: "g1", ...member(u) })),
      responses: [
        { issue_id: "I4", user_id: "yazar", body: "Merhaba", response_media: [] },
        { issue_id: "I4", user_id: "bos-taslak", body: "", response_media: [] },
        { issue_id: "I4", user_id: "bosluk", body: "   \n ", response_media: [] },
        { issue_id: "I4", user_id: "foto", body: "", response_media: [{ id: "m1" }] },
        { issue_id: "I3", user_id: "onceki", body: "Önceki sayıda yazdım", response_media: [] },
        { issue_id: "OPEN", user_id: "acik", body: "Açık sayıda yazdım", response_media: [] },
        { issue_id: "OTHER", user_id: "sessiz", body: "Başka grupta", response_media: [] },
      ],
      votes: [{ issue_id: "I4", user_id: "oycu" }],
      issue_questions: [
        { issue_id: "I4", asked_by: "soran" },
        { issue_id: "I4", asked_by: null },
        { issue_id: "I3", asked_by: "sessiz" },
      ],
    });
  });

  test("counts added questions, written answers, media-only answers and votes; ignores empty drafts, old issues and other groups", async () => {
    const active = await activeMemberIds("g1");
    assert.deepEqual([...active].sort(), ["foto", "oycu", "soran", "yazar"]);
  });

  test("answers in the still-open issue do not count yet (the page and reminders handle those separately)", async () => {
    const active = await activeMemberIds("g1");
    assert.equal(active.has("acik"), false);
  });
});
