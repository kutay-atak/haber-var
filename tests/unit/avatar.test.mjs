// Profile photos: only a file in the person's own Cloudinary folder may ever be deleted.
import assert from "node:assert/strict";
import { before, describe, test } from "node:test";
import { imageUrl } from "@/lib/cloudinary-url";
import { avatarIdFromUrl, avatarPrefix } from "@/lib/media/avatar";

describe("avatarIdFromUrl", () => {
  before(() => {
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = "demo";
  });
  const url = (id) => imageUrl(id, { width: 256, height: 256 });

  test("finds the file behind an uploaded photo", () => {
    const id = `${avatarPrefix("u1")}3f2a-77`;
    assert.equal(avatarIdFromUrl(url(id), "u1"), id);
  });

  test("ignores Google photos, no photo, other people's files and group media", () => {
    assert.equal(avatarIdFromUrl("https://lh3.googleusercontent.com/a/x=s96-c", "u1"), null);
    assert.equal(avatarIdFromUrl(null, "u1"), null);
    assert.equal(avatarIdFromUrl(url(`${avatarPrefix("u2")}file`), "u1"), null);
    assert.equal(avatarIdFromUrl(url("haber-var/group/issue/u1/file"), "u1"), null);
  });

  test("ignores hand-made addresses that try to point elsewhere", () => {
    assert.equal(avatarIdFromUrl(`https://evil.example/${avatarPrefix("u1")}file`, "u1"), null);
    assert.equal(avatarIdFromUrl(url(`${avatarPrefix("u1")}../u2/file`), "u1"), null);
  });
});
