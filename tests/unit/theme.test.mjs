// New Year theme: the admin's switch is stored next to the group's newspaper design
// (groups.default_design.appTheme) without changing the newspaper itself.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { DEFAULT_DESIGN, parseDesign, toGroupDefault } from "@/lib/design";
import { appThemeOf, withAppTheme } from "@/lib/theme";

describe("New Year theme setting", () => {
  test("counts only when switched on", () => {
    assert.equal(appThemeOf({ appTheme: "newyear" }), "newyear");
    for (const value of [undefined, null, {}, [], "newyear", { appTheme: "summer" }]) {
      assert.equal(appThemeOf(value), null);
    }
  });

  test("switching it on and off keeps the group's newspaper design", () => {
    const design = { palette: "ocean", textSize: "l" };
    const on = withAppTheme(design, "newyear");
    assert.deepEqual(on, { palette: "ocean", textSize: "l", appTheme: "newyear" });
    assert.deepEqual(withAppTheme(on, null), design);
    assert.deepEqual(design, { palette: "ocean", textSize: "l" }, "the stored design is not modified in place");
    assert.deepEqual(withAppTheme(null, "newyear"), { appTheme: "newyear" });
  });

  test("the newspaper ignores it", () => {
    assert.deepEqual(parseDesign({ appTheme: "newyear" }), DEFAULT_DESIGN);
  });

  test("saving a design as the group default keeps the theme as it was", () => {
    const design = parseDesign({ textSize: "l", editorNote: "Merhaba" });
    const saved = toGroupDefault(design, { appTheme: "newyear", textSize: "s" });
    assert.equal(appThemeOf(saved), "newyear");
    assert.equal(saved.textSize, "l");
    assert.equal(saved.editorNote, "", "per-issue texts are not copied to the group default");
    assert.equal(appThemeOf(toGroupDefault(design, {})), null);
    assert.equal(appThemeOf(toGroupDefault(design)), null);
  });
});
