import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { notices, pages, redirects, site } from "./pages";

const desktopOnly = (name: string) => test.skip(name.startsWith("mobile"), "desktop projects cover this");

test("sitemap lists the SPEC-15 pages", () => {
  for (const p of ["/", "/how-it-works/", "/security/", "/privacy/", "/hi/privacy/", "/terms/", "/grievance/", "/account-deletion/", "/support/", "/contact/"]) {
    expect(pages).toContain(p);
  }
});

test("W15-01 every page loads with a title and every internal link returns 200", async ({ page, request }, info) => {
  desktopOnly(info.project.name);
  const links = new Set<string>();
  for (const path of pages) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    expect((await page.title()).trim().length, `${path} title`).toBeGreaterThan(0);
    await expect(page.locator("h1"), `${path} h1`).toHaveCount(1);
    for (const href of await page.locator("a[href]").evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) {
      if (href.startsWith("/")) links.add(href.split("#")[0]);
      else if (!/^(mailto:|#)/.test(href)) throw new Error(`${path}: external link ${href}`);
    }
  }
  for (const href of links) expect((await request.get(href)).status(), href).toBe(200);
  expect((await request.get("/no-such-page/")).status()).toBe(404);
});

test("old URLs redirect to the new pages", async ({ page }, info) => {
  desktopOnly(info.project.name);
  for (const [from, to] of Object.entries(redirects)) {
    await page.goto(from);
    await expect(page, from).toHaveURL(new RegExp(`${to.replace(/\//g, "\\/")}$`));
  }
});

test("W15-02 pages request only the site's own origin and break no CSP rule", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const foreign: string[] = [];
  const cspErrors: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.protocol !== "data:" && u.origin !== origin) foreign.push(r.url());
  });
  page.on("console", (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) cspErrors.push(m.text());
  });
  for (const path of pages) {
    await page.goto(path, { waitUntil: "networkidle" });
    expect(await page.locator("script").count(), `${path} has scripts`).toBe(0);
  }
  expect(foreign).toEqual([]);
  expect(cspErrors).toEqual([]);
});

test("W15-03 privacy pages show the app's notice versions", async ({ page }, info) => {
  desktopOnly(info.project.name);
  for (const [lang, path] of [["en", "/privacy/"], ["hi", "/hi/privacy/"]]) {
    await page.goto(path);
    for (const kind of ["account", "sync", "crash"]) {
      const expected = notices.find((n) => n.language === lang && n.kind === kind)!.version;
      await expect(page.getByTestId(`notice-version-${kind}`), `${lang} ${kind}`).toHaveText(expected);
    }
  }
});

test("W15-04 Hindi privacy page exists with lang=hi and is linked from the English page", async ({ page }, info) => {
  desktopOnly(info.project.name);
  await page.goto("/privacy/");
  await page.getByTestId("other-language").click();
  await expect(page).toHaveURL(/\/hi\/privacy\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByTestId("other-language")).toHaveAttribute("href", "/privacy/");
});

test("W15-05 grievance page shows the officer block and the 24-hour and 15-day commitments", async ({ page }, info) => {
  desktopOnly(info.project.name);
  await page.goto("/grievance/");
  await expect(page.getByTestId("grievance-officer")).toBeVisible();
  await expect(page.getByTestId("grievance-commitments")).toContainText("24 hours");
  await expect(page.getByTestId("grievance-commitments")).toContainText("15 days");
});

test("W15-06 account deletion steps use the app's labels in order", async ({ page }, info) => {
  desktopOnly(info.project.name);
  await page.goto("/account-deletion/");
  const labels = await page.getByTestId("deletion-steps").locator(".label").allTextContents();
  expect(labels).toEqual(site.deletionLabels);
  expect(site.deletionLabels).toEqual(["Settings", "Account", "Delete account"]);
  await expect(page.getByText("Lost your phone?")).toBeVisible();
});

test("W15-07 no banned claims on any page", async ({ page }, info) => {
  desktopOnly(info.project.name);
  const banned = [/AI-powered/i, /cloud AI/i, /Supabase/i, /Razorpay/i, /\bRender\b/, /SOC ?2/i, /HIPAA/i];
  for (const path of [...pages, "/404.html"]) {
    await page.goto(path);
    const html = await page.content();
    for (const re of banned) expect(html.match(re), `${path}: ${re}`).toBeNull();
  }
});

test("security claims each cite their ADR", async ({ page }, info) => {
  desktopOnly(info.project.name);
  await page.goto("/security/");
  const sources = await page.locator("section[data-source]").evaluateAll((s) => s.map((e) => e.getAttribute("data-source")));
  for (const adr of ["ADR-002", "ADR-004", "ADR-005"]) expect(sources).toContain(adr);
});

test("W15-08 no serious or critical accessibility violations", async ({ page }) => {
  for (const path of pages) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${path}: ${v.id} (${v.nodes.length})`)).toEqual([]);
  }
});

test("W15-09 mobile: no horizontal scroll and the menu opens", async ({ page }, info) => {
  test.skip(!info.project.name.startsWith("mobile"), "mobile projects only");
  for (const path of pages) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
  await page.goto("/");
  const menu = page.getByTestId("mobile-nav");
  await menu.locator("summary").click();
  await expect(menu.getByRole("link", { name: "Privacy" })).toBeVisible();
  await menu.getByRole("link", { name: "Support" }).click();
  await expect(page).toHaveURL(/\/support\/$/);
});

test.describe("launch gates @launch", () => {
  test("G3: grievance officer named", async ({ page }) => {
    await page.goto("/grievance/");
    await expect(page.getByTestId("officer-name")).toBeVisible();
    await expect(page.getByTestId("officer-email")).toBeVisible();
  });
  test("G3: notices at v1.0 and terms final (no draft banners)", async ({ page }) => {
    for (const path of ["/privacy/", "/hi/privacy/", "/terms/"]) {
      await page.goto(path);
      await expect(page.getByTestId("draft-banner"), path).toHaveCount(0);
    }
  });
});

test("W15-10 live site sends the security headers @live", async ({ request }) => {
  const required = ["content-security-policy", "strict-transport-security", "x-content-type-options", "referrer-policy"];
  for (const path of pages) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    const h = res.headers();
    for (const name of required) expect(h[name], `${path} ${name}`).toBeTruthy();
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("no-referrer");
    expect(h["content-security-policy"]).toContain("default-src 'self'");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  }
});
