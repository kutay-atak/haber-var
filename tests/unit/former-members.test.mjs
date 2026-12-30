// People who left the group keep their name in old newspapers.
import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import { getFormerMembers } from "@/lib/data/former-members";
import { reset } from "./fakes/supabase-admin.ts";

describe("getFormerMembers", () => {
  beforeEach(() =>
    reset({
      profiles: [
        { id: "u1", display_name: "Can", avatar_url: null, email_opt_in: true },
        { id: "u2", display_name: "Ece", avatar_url: "https://example.com/e.png", email_opt_in: false },
      ],
    }),
  );

  test("returns only the name and photo of the people asked for", async () => {
    const found = await getFormerMembers(["u2", "u2", null, undefined, "deleted"]);
    assert.deepEqual([...found], [["u2", { display_name: "Ece", avatar_url: "https://example.com/e.png" }]]);
  });

  test("does not touch the database when nobody is missing", async () => {
    const found = await getFormerMembers([], () => assert.fail("should not be called"));
    assert.equal(found.size, 0);
  });

  test("a read error does not break the newspaper", async () => {
    const found = await getFormerMembers(["u1"], () => {
      throw new Error("offline");
    });
    assert.equal(found.size, 0);
  });
});
