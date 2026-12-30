// Dark mode: every token has a dark value and the text/background pairs stay readable (WCAG AA).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { toColorMode } from "@/lib/color-mode";

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8").replaceAll("\r\n", "\n");
const tokens = (from) => {
  const start = css.indexOf(from);
  assert.ok(start >= 0, from);
  return Object.fromEntries([...css.slice(start, css.indexOf("}", start)).matchAll(/--color-([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
};
const light = tokens("@theme {");
const dark = tokens(":root:root:root {");
const paper = tokens(".np-root,\n.hv-light {");

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const surfaces = ["cream", "paper", "sand", "surface"];
const PAIRS = [
  ...["ink", "ink-soft", "terracotta-deep", "danger-ink"].flatMap((text) => surfaces.map((bg) => [text, bg])),
  ...["terracotta-deep", "terracotta-ink", "sage-deep", "sage-ink", "ink"].map((bg) => ["on-accent", bg]),
  ["terracotta-ink", "terracotta-soft"], ["sage-deep", "sage-soft"], ["mustard-ink", "mustard-soft"], ["sky-ink", "sky-soft"], ["blush-ink", "blush"],
  ["danger-ink", "danger-soft"], ["danger-ink", "danger-line"], ["ink", "mustard"],
];

describe("dark mode colors", () => {
  test("every color has a dark value, and paper-like areas get every light value back", () => {
    assert.deepEqual(Object.keys(dark).sort(), Object.keys(light).sort());
    assert.deepEqual(paper, light);
  });

  test("text stays readable on every surface it is used on", () => {
    const weak = PAIRS.filter(([text, bg]) => contrast(dark[text], dark[bg]) < 4.5).map(([text, bg]) => `${text} on ${bg}: ${contrast(dark[text], dark[bg]).toFixed(2)}`);
    assert.deepEqual(weak, []);
  });

  test("an unknown cookie value follows the device", () => {
    assert.deepEqual(["dark", "light", "auto", "x", undefined].map(toColorMode), ["dark", "light", "auto", "auto", "auto"]);
  });
});
