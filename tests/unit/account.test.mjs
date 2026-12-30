// Deleting an account: never leaves a group without an admin, and cleans up files and one-person groups.
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { deleteAccount } from "@/lib/account";
import { deleted } from "./fakes/cloudinary.ts";
import { createAdminClient, db, reset, users } from "./fakes/supabase-admin.ts";

const member = (group_id, user_id, role = "member") => ({ group_id, user_id, role });

describe("deleteAccount", () => {
  beforeEach(() => {
    deleted.length = 0;
    reset(
      {
        groups: [{ id: "solo" }, { id: "shared" }, { id: "other" }],
        group_members: [member("solo", "me", "admin"), member("shared", "me"), member("shared", "ece", "admin"), member("other", "ece", "admin")],
        response_media: [
          { public_id: "haber-var/shared/i1/me/a", kind: "image", user_id: "me" },
          { public_id: "haber-var/shared/i1/ece/b", kind: "image", user_id: "ece" },
        ],
      },
      { me: {}, ece: {} },
    );
  });

  test("removes the account, its files and the groups it was alone in; nothing of anyone else", async () => {
    assert.deepEqual(await deleteAccount(createAdminClient(), "me"), { orphaned: [] });
    assert.deepEqual(Object.keys(users), ["ece"]);
    assert.deepEqual(db.groups.map((g) => g.id), ["shared", "other"]);
    assert.deepEqual(deleted, ["haber-var/shared/i1/me/a", "haber-var/avatars/me/", "haber-var/solo/"]);
  });

  test("refuses, touching nothing, while the person is the only admin of a group with others", async () => {
    db.group_members.find((m) => m.group_id === "shared" && m.user_id === "me").role = "admin";
    db.group_members.find((m) => m.group_id === "shared" && m.user_id === "ece").role = "editor";
    assert.deepEqual(await deleteAccount(createAdminClient(), "me"), { orphaned: ["shared"] });
    assert.deepEqual(Object.keys(users), ["me", "ece"]);
    assert.equal(db.groups.length, 3);
    assert.deepEqual(deleted, []);
  });

  test("a second admin is enough", async () => {
    db.group_members.find((m) => m.group_id === "shared" && m.user_id === "me").role = "admin";
    assert.deepEqual(await deleteAccount(createAdminClient(), "me"), { orphaned: [] });
  });

  test("if the account cannot be deleted, files and groups stay", async () => {
    delete users.me;
    await assert.rejects(async () => deleteAccount(createAdminClient(), "me"));
    assert.equal(db.groups.length, 3);
    assert.deepEqual(deleted, []);
  });
});
