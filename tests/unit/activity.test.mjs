// "Aktif yazar" kuralı: son 3 yayımlanmış sayının en az birinde yanıt ya da oy.
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { activeMemberIds, computeActiveMembers, whoCandidates } from "@/lib/activity";
import { reset } from "./fakes/supabase-admin.ts";

const day = (n) => new Date(Date.UTC(2026, 9, n, 10)).toISOString();
// Dört yayımlanmış sayı: her biri bir gün önce başlıyor. Son üçü I2, I3, I4.
const issue = (id, publishedDay) => ({ id, opened_at: day(publishedDay - 1), created_at: day(publishedDay - 2), published_at: day(publishedDay) });
const ISSUES = [issue("I1", 2), issue("I2", 9), issue("I3", 16), issue("I4", 23)];
const member = (user_id, joinedDay = 1) => ({ user_id, joined_at: day(joinedDay) });
const took = (issue_id, user_id) => ({ issue_id, user_id });

describe("computeActiveMembers", () => {
  test("one answer or vote in any of the last three issues is enough", () => {
    const active = computeActiveMembers(
      [member("yazar"), member("oycu"), member("eski"), member("sessiz")],
      ISSUES,
      [took("I4", "yazar"), took("I2", "oycu"), took("I1", "eski")],
    );
    assert.deepEqual([...active].sort(), ["oycu", "yazar"]);
  });

  test("only the three most recent published issues count, whatever the input order", () => {
    const shuffled = [ISSUES[2], ISSUES[0], ISSUES[3], ISSUES[1]];
    const active = computeActiveMembers([member("eski")], shuffled, [took("I1", "eski")]);
    assert.equal(active.has("eski"), false);
  });

  test("new members stay active until three issues have started since they joined", () => {
    const active = computeActiveMembers(
      // "yeni" katıldığında I3 çoktan başlamıştı: sadece I4 onun için bir fırsattı.
      // "ortada" I2 başladıktan sonra katıldı: I3 ve I4, iki fırsat.
      [member("yeni", 17), member("ortada", 10), member("baştan", 1)],
      ISSUES,
      [],
    );
    assert.deepEqual([...active].sort(), ["ortada", "yeni"]);
  });

  test("a group with fewer than three published issues treats everyone as active", () => {
    const active = computeActiveMembers([member("a"), member("b")], ISSUES.slice(0, 2), []);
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
      group_members: ["yazar", "bos-taslak", "bosluk", "foto", "oycu", "eski", "sessiz", "acik"].map((u) => ({ group_id: "g1", ...member(u) })),
      responses: [
        { issue_id: "I4", user_id: "yazar", body: "Merhaba", response_media: [] },
        { issue_id: "I3", user_id: "bos-taslak", body: "", response_media: [] },
        { issue_id: "I3", user_id: "bosluk", body: "   \n ", response_media: [] },
        { issue_id: "I2", user_id: "foto", body: "", response_media: [{ id: "m1" }] },
        { issue_id: "I1", user_id: "eski", body: "Eskiden yazardım", response_media: [] },
        { issue_id: "OPEN", user_id: "acik", body: "Açık sayıda yazdım", response_media: [] },
        { issue_id: "OTHER", user_id: "sessiz", body: "Başka grupta", response_media: [] },
      ],
      votes: [{ issue_id: "I3", user_id: "oycu" }],
    });
  });

  test("counts written answers, media-only answers and votes; ignores empty drafts, old issues and other groups", async () => {
    const active = await activeMemberIds("g1");
    assert.deepEqual([...active].sort(), ["foto", "oycu", "yazar"]);
  });

  test("answers in the still-open issue do not count yet (the page and reminders handle those separately)", async () => {
    const active = await activeMemberIds("g1");
    assert.equal(active.has("acik"), false);
  });
});

describe("whoCandidates (the people you can vote for in \"Most likely to…\")", () => {
  const members = ["a", "b", "c", "d"].map((user_id) => ({ user_id }));
  const ids = (list) => list.map((m) => m.user_id);

  test("active members plus anyone who took part in this issue", () => {
    assert.deepEqual(ids(whoCandidates(members, new Set(["a", "b"]), ["c"], [])), ["a", "b", "c"]);
  });

  test("keeps someone you already voted for, so your vote doesn't vanish from the list", () => {
    assert.deepEqual(ids(whoCandidates(members, new Set(["a", "b"]), [], ["d", null])), ["a", "b", "d"]);
  });

  test("falls back to everyone when activity is unknown or fewer than two people are left", () => {
    assert.deepEqual(ids(whoCandidates(members, null, [], [])), ["a", "b", "c", "d"]);
    assert.deepEqual(ids(whoCandidates(members, new Set(["a"]), [], [])), ["a", "b", "c", "d"]);
  });
});
