// PDF archive: every published issue is saved to Drive exactly once, and only our own server can open the page it prints.
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, test } from "node:test";
import { db, reset } from "./fakes/supabase-admin.ts";

process.env.GOOGLE_CLIENT_ID = "cid";
process.env.GOOGLE_CLIENT_SECRET = "cs";
process.env.CRON_SECRET = "cron-secret";
process.env.NEXT_PUBLIC_APP_URL = "https://haber.test";

const { archiveIssues, archivePage } = await import("@/lib/archive");
const { createPdfPass, isValidPdfPass } = await import("@/lib/pdf-pass");

const realFetch = globalThis.fetch;
let uploads;
let uploadFails;
let folders;
async function fakeGoogle(url, init = {}) {
  if (url.includes("oauth2")) return Response.json({ access_token: "at" });
  if (url.includes("/about")) return Response.json({ user: { emailAddress: "owner@x.y" } });
  if (url.includes("/upload/")) {
    if (uploadFails) return new Response("no", { status: 500 });
    uploads.push(JSON.parse(Buffer.from(init.body).toString("utf8").split("\r\n\r\n")[1].split("\r\n--")[0]));
    return Response.json({ id: "x" });
  }
  if (init.method === "POST") {
    const { name } = JSON.parse(init.body);
    folders.push(name);
    return Response.json({ id: `folder-${name}` });
  }
  return Response.json({ trashed: false });
}

const issue = (id, number, day) => ({ id, number, group_id: "g1", status: "published", published_at: `2026-12-${day}T20:00:00Z`, groups: { name: "Kuzenler" } });
const render = async () => Buffer.from("%PDF");
const state = (id) => db.app_secrets.find((r) => r.key === `pdf:${id}`)?.value;

describe("archiveIssues", () => {
  before(() => (globalThis.fetch = fakeGoogle));
  after(() => (globalThis.fetch = realFetch));
  beforeEach(() => {
    uploads = [];
    folders = [];
    uploadFails = false;
    reset({
      issues: [issue("i1", 1, "01"), issue("i2", 2, "20"), { ...issue("i3", 3, "28"), status: "open" }, { ...issue("i9", 9, "29"), group_id: "g2" }],
      group_members: [{ group_id: "g1", user_id: "me" }, { group_id: "g2", user_id: "stranger" }],
      app_secrets: [{ key: "google_drive", value: JSON.stringify({ refresh_token: "rt" }) }],
    }, { me: { email: "owner@x.y" }, stranger: { email: "s@x.y" } });
  });

  test("saves every published issue once, newest first", async () => {
    const first = await archiveIssues(render, 1000);
    assert.equal(first.saved, 2);
    assert.deepEqual(uploads.map((u) => u.name), ["Kuzenler - Sayı 2 (2026-12-20).pdf", "Kuzenler - Sayı 1 (2026-12-01).pdf"]);
    assert.deepEqual(uploads[0].parents, ["folder-gazeteler"]);
    const again = await archiveIssues(render, 1000);
    assert.equal(again.saved, 0);
    assert.equal(uploads.length, 2);
    assert.equal(folders.filter((n) => n === "gazeteler").length, 1);
  });

  test("newspapers of groups the owner is not in are never printed", async () => {
    const seen = [];
    await archiveIssues(async (id) => (seen.push(id), render()), 1000);
    assert.deepEqual(seen, ["i2", "i1"]);
    assert.equal(state("i9"), undefined);
  });

  test("two runs at the same moment do not save the same issue twice", async () => {
    await Promise.all([archiveIssues(render, 1000), archiveIssues(render, 1000)]);
    assert.equal(uploads.length, 2);
  });

  test("a failed issue is retried next time and does not stop the others", async () => {
    const flaky = async (id) => (id === "i2" ? Promise.reject(new Error("boom")) : render());
    const summary = await archiveIssues(flaky, 1000);
    assert.deepEqual([summary.saved, summary.failed], [1, 1]);
    assert.equal(state("i2"), undefined);
    uploadFails = true;
    assert.equal((await archiveIssues(render, 1000)).failed, 1);
    uploadFails = false;
    assert.equal((await archiveIssues(render, 1000)).saved, 1);
  });

  test("a run that died halfway is taken over after a while, not before", async () => {
    db.app_secrets.push({ key: "pdf:i1", value: String(Date.now() - 60_000) }, { key: "pdf:i2", value: String(Date.now() - 60 * 60_000) });
    assert.equal((await archiveIssues(render, 1000)).saved, 1);
    assert.equal(state("i2"), "done");
    assert.notEqual(state("i1"), "done");
  });

  test("an issue nobody wrote in is skipped for good", async () => {
    assert.equal((await archiveIssues(async () => null, 1000)).empty, 2);
    assert.equal(uploads.length, 0);
    assert.equal(state("i1"), "done");
  });

  test("does nothing when Drive is not connected, and leaves the rest for later when time is up", async () => {
    assert.equal((await archiveIssues(render, -1)).pending, 2);
    db.app_secrets = [];
    assert.equal((await archiveIssues(() => assert.fail("should not render"), 1000)).configured, false);
  });
});

describe("the pass for the printed page", () => {
  test("works for one issue and a few minutes only", () => {
    const now = Date.now();
    const pass = createPdfPass("i1", now);
    assert.equal(isValidPdfPass(pass, "i1", now), true);
    assert.equal(isValidPdfPass(pass, "i2", now), false);
    assert.equal(isValidPdfPass(pass, "i1", now + 6 * 60_000), false);
    assert.equal(isValidPdfPass(`${now + 9e9}.${pass.split(".")[1]}`, "i1", now), false);
    for (const bad of [undefined, "", ".", "x.y", "NaN."]) assert.equal(isValidPdfPass(bad, "i1", now), false);
  });

  test("travels in a secure cookie, not in the address", () => {
    const { url, cookies } = archivePage("i1");
    assert.equal(url, "https://haber.test/arsiv/i1");
    assert.ok(cookies.every((c) => c.secure && c.httpOnly && c.domain === "haber.test"));
  });
});
