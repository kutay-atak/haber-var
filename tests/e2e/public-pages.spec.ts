import { expect, test, type Page } from "@playwright/test";
import { TEMPLATES, TEMPLATE_IDS } from "../../src/lib/issues";

// Pages that work without an account or a database.

const noHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  return errors;
}

test.describe("landing page", () => {
  test("renders in the browser language (Turkish here) and links to the privacy page", async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Giriş yap" })).toBeVisible();
    await expect(page.locator('footer a[href="/gizlilik"]')).toHaveCount(1);
    expect(await noHorizontalScroll(page)).toBe(true);
    expect(errors).toEqual([]);
  });

  test("switches to English with the language cookie", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "hv-locale", value: "en", url: baseURL! }]);
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
    await expect(page.locator('footer a[href="/gizlilik"]')).toHaveText("Privacy");
  });

  test("speaks Dutch and French too", async ({ page, context, baseURL }) => {
    for (const [locale, login, privacy] of [
      ["nl", "Inloggen", "Privacy"],
      ["fr", "Se connecter", "Confidentialité"],
    ]) {
      await context.addCookies([{ name: "hv-locale", value: locale, url: baseURL! }]);
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("link", { name: login })).toBeVisible();
      await expect(page.locator('footer a[href="/gizlilik"]')).toHaveText(privacy);
      expect(await noHorizontalScroll(page)).toBe(true);
    }
  });

  test("the language buttons switch the page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "NL", exact: true }).click();
    await expect(page.getByRole("link", { name: "Inloggen" })).toBeVisible();
    await page.getByRole("button", { name: "FR", exact: true }).click();
    await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();
  });
});

test.describe("privacy page", () => {
  test("is public and complete", async ({ page }) => {
    const response = await page.goto("/gizlilik");
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe("/gizlilik");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gizlilik Politikası");
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(13);
    const found = await page
      .locator('nav[aria-labelledby="icindekiler"] a')
      .evaluateAll((links) => links.map((a) => Boolean(document.querySelector(a.getAttribute("href")!))));
    expect(found, "every entry in the contents leads to a section").toEqual(Array(13).fill(true));
    expect(await noHorizontalScroll(page)).toBe(true);
  });

  for (const [locale, title] of [
    ["en", "Privacy Policy"],
    ["nl", "Privacybeleid"],
    ["fr", "Politique de confidentialité"],
  ]) {
    test(`fits the screen in ${locale}`, async ({ page, context, baseURL }) => {
      await context.addCookies([{ name: "hv-locale", value: locale, url: baseURL! }]);
      await page.goto("/gizlilik");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      expect(await noHorizontalScroll(page)).toBe(true);
    });
  }
});

test.describe("design studio demo", () => {
  for (const id of TEMPLATE_IDS) {
    test(`renders the ${id} template from its slug`, async ({ page }) => {
      const errors = collectErrors(page);
      await page.goto(`/sablonlar?gorunum=${TEMPLATES[id].slug}`);
      const paper = page.locator(`.np-root[data-template="${id}"]`);
      await expect(paper).toBeVisible();
      // Sample issue: at least one question and one answer are typeset.
      await expect(paper.locator("h2, h3").first()).toBeVisible();
      expect(await noHorizontalScroll(page)).toBe(true);
      expect(errors).toEqual([]);
    });
  }

  test("the sample issue follows the language", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "hv-locale", value: "fr", url: baseURL! }]);
    await page.goto("/sablonlar?gorunum=gazete");
    const paper = page.locator(".np-root");
    await expect(paper).toContainText("Le Club des Cousins");
    await expect(paper).toContainText("Qu'est-ce qui t'a le plus fait rire ce mois-ci");
  });

  test("an unknown slug falls back to the classic template", async ({ page }) => {
    await page.goto("/sablonlar?gorunum=yok-boyle-bir-sey");
    await expect(page.locator('.np-root[data-template="classic"]')).toBeVisible();
  });

  test("print view hides the studio controls and keeps the newspaper", async ({ page }) => {
    await page.goto("/sablonlar?gorunum=gazete");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".np-root")).toBeVisible();
    for (const element of await page.locator(".no-print").all()) {
      await expect(element).toBeHidden();
    }
  });
});

test.describe("offline and install metadata", () => {
  test("serves the offline page, the manifest and the service worker", async ({ request }) => {
    const offline = await request.get("/offline.html");
    expect(offline.status()).toBe(200);
    expect(await offline.text()).toContain("Haber Var");

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    const body = await manifest.json();
    expect(body.name).toContain("Haber Var");
    expect(body.display).toBe("standalone");

    const worker = await request.get("/sw.js");
    expect(worker.status()).toBe(200);
    expect(await worker.text()).toContain("notificationclick");
  });
});

test.describe("dark mode", () => {
  const background = (page: Page, selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).backgroundColor);

  test("follows the device, and the newspaper keeps its own paper", async ({ page }) => {
    await page.goto("/sablonlar");
    const [light, paper] = [await background(page, "body"), await background(page, ".np-root")];
    await page.emulateMedia({ colorScheme: "dark" });
    expect(await background(page, "body")).not.toBe(light);
    expect(await background(page, ".np-root")).toBe(paper);
  });

  test("a saved choice wins over the device, and print is always light", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "hv-mode", value: "dark", url: baseURL! }]);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/gizlilik");
    const dark = await background(page, "body");
    await page.emulateMedia({ media: "print" });
    expect(await background(page, "body")).toBe("rgb(255, 255, 255)");
    await context.addCookies([{ name: "hv-mode", value: "light", url: baseURL! }]);
    await page.emulateMedia({ media: "screen", colorScheme: "dark" });
    await page.reload();
    expect(await background(page, "body")).not.toBe(dark);
  });
});
