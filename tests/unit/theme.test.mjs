// App themes (New Year, Valentine's Day, Celebration, Halloween): the group creator's choice is
// stored next to the group's newspaper design (groups.default_design.appTheme) without changing
// the newspaper itself.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { DEFAULT_DESIGN, parseDesign, toGroupDefault } from "@/lib/design";
import { APP_THEMES, appThemeOf, isAppTheme, withAppTheme } from "@/lib/theme";

describe("app theme setting", () => {
  test("every theme in the dropdown is recognised, anything else counts as no theme", () => {
    assert.deepEqual([...APP_THEMES], ["newyear", "valentine", "celebration", "halloween"]);
    for (const theme of APP_THEMES) {
      assert.equal(isAppTheme(theme), true);
      assert.equal(appThemeOf({ appTheme: theme }), theme);
    }
    for (const value of [undefined, null, {}, [], "newyear", { appTheme: "summer" }, { appTheme: 1 }, { appTheme: "" }]) {
      assert.equal(appThemeOf(value), null);
    }
    assert.equal(isAppTheme("summer"), false);
    assert.equal(isAppTheme(null), false);
  });

  test("choosing, switching and clearing a theme keeps the group's newspaper design", () => {
    const design = { palette: "ocean", textSize: "l" };
    const valentine = withAppTheme(design, "valentine");
    assert.deepEqual(valentine, { palette: "ocean", textSize: "l", appTheme: "valentine" });
    assert.deepEqual(withAppTheme(valentine, "halloween"), { palette: "ocean", textSize: "l", appTheme: "halloween" });
    assert.deepEqual(withAppTheme(valentine, null), design);
    assert.deepEqual(design, { palette: "ocean", textSize: "l" }, "the stored design is not modified in place");
    assert.deepEqual(withAppTheme(null, "newyear"), { appTheme: "newyear" });
  });

  test("the newspaper ignores it", () => {
    for (const theme of APP_THEMES) assert.deepEqual(parseDesign({ appTheme: theme }), DEFAULT_DESIGN);
  });

  test("saving a design as the group default keeps the theme as it was", () => {
    const design = parseDesign({ textSize: "l", editorNote: "Merhaba" });
    const saved = toGroupDefault(design, { appTheme: "celebration", textSize: "s" });
    assert.equal(appThemeOf(saved), "celebration");
    assert.equal(saved.textSize, "l");
    assert.equal(saved.editorNote, "", "per-issue texts are not copied to the group default");
    assert.equal(appThemeOf(toGroupDefault(design, {})), null);
    assert.equal(appThemeOf(toGroupDefault(design)), null);
  });
});
