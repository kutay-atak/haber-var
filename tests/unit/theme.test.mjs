// App themes (New Year, Valentine's Day, Celebration, Halloween). The group creator picks Automatic
// (the default: themes follow the calendar), None, or one theme. The choice is stored next to the
// group's newspaper design (groups.default_design.appTheme) without changing the newspaper itself.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { DEFAULT_DESIGN, parseDesign, toGroupDefault } from "@/lib/design";
import {
  APP_THEMES,
  effectiveTheme,
  isAppTheme,
  isThemeChoice,
  seasonalTheme,
  themeChoiceOf,
  withThemeChoice,
} from "@/lib/theme";

/** Noon in Turkey on that calendar day. */
const day = (iso) => new Date(`${iso}T12:00:00+03:00`);

describe("app theme setting", () => {
  test("Automatic is the default; None and every theme in the dropdown are recognised", () => {
    assert.deepEqual([...APP_THEMES], ["newyear", "valentine", "celebration", "halloween"]);
    for (const choice of ["none", ...APP_THEMES]) {
      assert.equal(isThemeChoice(choice), true);
      assert.equal(themeChoiceOf({ appTheme: choice }), choice);
    }
    assert.equal(isThemeChoice("auto"), true);
    for (const value of [undefined, null, {}, [], "newyear", { appTheme: "summer" }, { appTheme: 1 }, { appTheme: "" }]) {
      assert.equal(themeChoiceOf(value), "auto");
    }
    assert.equal(isThemeChoice("summer"), false);
    assert.equal(isThemeChoice(null), false);
    assert.equal(isAppTheme("none"), false);
  });

  test("choosing, switching and going back to Automatic keeps the group's newspaper design", () => {
    const design = { palette: "ocean", textSize: "l" };
    const valentine = withThemeChoice(design, "valentine");
    assert.deepEqual(valentine, { palette: "ocean", textSize: "l", appTheme: "valentine" });
    assert.deepEqual(withThemeChoice(valentine, "none"), { palette: "ocean", textSize: "l", appTheme: "none" });
    assert.deepEqual(withThemeChoice(valentine, "auto"), design, "Automatic is stored as no key at all");
    assert.deepEqual(design, { palette: "ocean", textSize: "l" }, "the stored design is not modified in place");
    assert.deepEqual(withThemeChoice(null, "newyear"), { appTheme: "newyear" });
  });

  test("the newspaper ignores it", () => {
    for (const choice of ["none", ...APP_THEMES]) assert.deepEqual(parseDesign({ appTheme: choice }), DEFAULT_DESIGN);
  });

  test("saving a design as the group default keeps the theme choice as it was", () => {
    const design = parseDesign({ textSize: "l", editorNote: "Merhaba" });
    const saved = toGroupDefault(design, { appTheme: "celebration", textSize: "s" });
    assert.equal(themeChoiceOf(saved), "celebration");
    assert.equal(saved.textSize, "l");
    assert.equal(saved.editorNote, "", "per-issue texts are not copied to the group default");
    assert.equal(themeChoiceOf(toGroupDefault(design, { appTheme: "none" })), "none");
    assert.equal(themeChoiceOf(toGroupDefault(design, {})), "auto");
    assert.equal(themeChoiceOf(toGroupDefault(design)), "auto");
  });
});

describe("automatic theme by date", () => {
  test("holiday themes turn on as their dates approach and off after", () => {
    const expected = {
      "2026-11-30": null,
      "2026-12-01": "newyear",
      "2026-12-31": "newyear",
      "2027-01-03": "newyear",
      "2027-01-04": null,
      "2027-02-06": null,
      "2027-02-07": "valentine",
      "2027-02-15": "valentine",
      "2027-02-16": null,
      "2026-10-23": null,
      "2026-10-24": "halloween",
      "2026-11-01": "halloween",
      "2026-11-02": null,
      "2026-06-15": null,
    };
    for (const [iso, theme] of Object.entries(expected)) assert.equal(seasonalTheme(day(iso)), theme, iso);
  });

  test("days follow Turkish time", () => {
    // 30 November 21:30 UTC is already 1 December 00:30 in Turkey.
    assert.equal(seasonalTheme(new Date("2026-11-30T21:30:00Z")), "newyear");
    assert.equal(seasonalTheme(new Date("2026-11-30T20:30:00Z")), null);
  });

  test("Celebration around the group's anniversary, ahead of holidays", () => {
    const created = "2025-06-15T09:00:00.123456+00:00"; // as the database sends it
    assert.equal(seasonalTheme(day("2026-06-13"), created), null);
    assert.equal(seasonalTheme(day("2026-06-14"), created), "celebration");
    assert.equal(seasonalTheme(day("2026-06-15"), created), "celebration");
    assert.equal(seasonalTheme(day("2026-06-16"), created), "celebration");
    assert.equal(seasonalTheme(day("2026-06-17"), created), null);
    assert.equal(seasonalTheme(day("2025-06-16"), created), null, "not right after the group was founded");
    assert.equal(seasonalTheme(day("2026-12-24"), "2024-12-24T10:00:00Z"), "celebration", "ahead of New Year");
    // Founded on 31 December: the anniversary runs into New Year's Day.
    assert.equal(seasonalTheme(day("2027-01-01"), "2025-12-31T10:00:00Z"), "celebration");
    assert.equal(seasonalTheme(day("2027-01-02"), "2025-12-31T10:00:00Z"), "newyear");
    // Founded on 1 January: the day before the first anniversary counts.
    assert.equal(seasonalTheme(day("2026-12-31"), "2026-01-01T10:00:00Z"), "celebration");
    assert.equal(seasonalTheme(day("2026-01-02"), "2026-01-01T10:00:00Z"), "newyear");
  });

  test("a bad date never breaks the page", () => {
    assert.equal(seasonalTheme(new Date("not a date")), null);
    assert.equal(seasonalTheme(day("2026-06-15"), "not a date"), null);
    assert.equal(seasonalTheme(day("2026-12-10"), null), "newyear");
  });

  test("None turns themes off; a theme picked by hand stays on whatever the date", () => {
    const created = "2025-03-01T10:00:00Z";
    assert.equal(effectiveTheme("auto", day("2026-12-10"), created), "newyear");
    assert.equal(effectiveTheme("auto", day("2026-06-15"), created), null);
    assert.equal(effectiveTheme("none", day("2026-12-10"), created), null);
    assert.equal(effectiveTheme("none", day("2026-03-01"), created), null);
    assert.equal(effectiveTheme("halloween", day("2026-12-10"), created), "halloween");
    assert.equal(effectiveTheme("valentine", day("2026-06-15")), "valentine");
  });
});
