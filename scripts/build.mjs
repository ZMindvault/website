// Build the static site into dist/ (SPEC-15 2.1). No runtime JavaScript, no third-party
// requests: CSS is compiled by the Tailwind CLI, images are local, fonts are the system's.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const DIST = "dist";
const site = JSON.parse(readFileSync("content/site.json", "utf8"));
const { notices } = JSON.parse(readFileSync("content/notices.json", "utf8"));
const layout = readFileSync("src/layout.html", "utf8");

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function fill(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (m, key) => {
    if (!(key in values)) throw new Error(`unknown placeholder ${m}`);
    return values[key];
  });
}

const NAV = [
  ["/how-it-works/", "How it works"],
  ["/security/", "Security"],
  ["/privacy/", "Privacy"],
  ["/support/", "Support"],
];

function navLinks(current) {
  return NAV.map(([href, label]) => {
    const here = href === current ? ' aria-current="page"' : "";
    return `      <a class="nav-link" href="${href}"${here}>${label}</a>`;
  }).join("\n");
}

const officer = site.grievanceOfficer;
const officerNamed = Boolean(officer.name && officer.email);
const grievanceOfficerBlock = officerNamed
  ? `    <p class="text-lg font-semibold text-ink" data-testid="officer-name">${esc(officer.name)}</p>
    <p>Grievance officer, ${esc(site.company)}</p>
    <p>Email: <a data-testid="officer-email" href="mailto:${esc(officer.email)}">${esc(officer.email)}</a></p>
    <p>Address: ${esc(site.company)}, ${esc(site.address)}</p>`
  : `    <p class="text-lg font-semibold text-ink" data-testid="officer-pending">The grievance officer will be named here before MindVault launches.</p>
    <p>Until then, write to <a href="mailto:${esc(site.supportEmail)}">${esc(site.supportEmail)}</a>.</p>
    <p>Address: ${esc(site.company)}, ${esc(site.address)}</p>`;

const termsDraftBanner =
  site.terms.status === "final"
    ? ""
    : `  <p class="notice-box" data-testid="draft-banner"><strong>Draft.</strong> These terms are being reviewed and will be final before MindVault launches.</p>`;

const common = {
  company: esc(site.company),
  address: esc(site.address),
  supportEmail: esc(site.supportEmail),
  grievanceOfficerBlock,
  termsDraftBanner,
  label0: esc(site.deletionLabels[0]),
  label1: esc(site.deletionLabels[1]),
  label2: esc(site.deletionLabels[2]),
};

// --- privacy notice pages, generated from the app's notices --------------------------
const PRIVACY_TEXT = {
  en: {
    path: "/privacy/",
    title: "Privacy notice",
    description: "MindVault's privacy notice: the same text the app shows before you sign up, with its version.",
    intro: "This is the same notice the MindVault app shows before you sign up, word for word. The version below is the one recorded when you accept it.",
    draft: "This notice is a draft. The final version (1.0) will be published here and in the app before MindVault launches.",
    version: "Version",
    other: '<a href="/hi/privacy/" hreflang="hi" lang="hi" data-testid="other-language">यह सूचना हिन्दी में पढ़ें</a>',
    sections: { account: "Your account", sync: "If you turn on sync", crash: "If you turn on crash reports" },
    contact: `Questions or complaints: contact our <a href="/grievance/">grievance officer</a>. ${esc(site.company)}, ${esc(site.address)}.`,
    skip: "Skip to content",
  },
  hi: {
    path: "/hi/privacy/",
    title: "गोपनीयता सूचना",
    description: "MindVault की गोपनीयता सूचना: वही पाठ जो ऐप साइन अप से पहले दिखाता है, उसके संस्करण के साथ।",
    intro: "यह वही सूचना है जो MindVault ऐप साइन अप करने से पहले दिखाता है, शब्दशः। नीचे दिया गया संस्करण वही है जो आपके स्वीकार करने पर दर्ज होता है।",
    draft: "यह सूचना एक मसौदा है। अंतिम संस्करण (1.0) MindVault के लॉन्च से पहले यहाँ और ऐप में प्रकाशित किया जाएगा।",
    version: "संस्करण",
    other: '<a href="/privacy/" hreflang="en" lang="en" data-testid="other-language">Read this notice in English</a>',
    sections: { account: "आपका खाता", sync: "अगर आप सिंक चालू करते हैं", crash: "अगर आप क्रैश रिपोर्ट चालू करते हैं" },
    contact: `प्रश्न या शिकायत: हमारे <a href="/grievance/">शिकायत अधिकारी</a> से संपर्क करें। ${esc(site.company)}, ${esc(site.address)}.`,
    skip: "सामग्री पर जाएँ",
  },
};

function isFinal(version) {
  const m = version.match(/-(\d+)\.(\d+)(?:\.(\d+))?$/);
  return Boolean(m) && Number(m[1]) >= 1;
}

function privacyPage(lang) {
  const t = PRIVACY_TEXT[lang];
  const ofLang = notices.filter((n) => n.language === lang);
  const account = ofLang.find((n) => n.kind === "account");
  if (!account) throw new Error(`no account notice for ${lang}`);
  const blocks = ["account", "sync", "crash"].map((kind) => {
    const n = ofLang.find((x) => x.kind === kind);
    if (!n) throw new Error(`missing ${kind} notice for ${lang}`);
    const paras = n.paragraphs.map((p) => `    <p>${esc(p)}</p>`).join("\n");
    return `  <section data-notice-kind="${kind}">
    <h2>${esc(t.sections[kind])}</h2>
    <p class="meta">${t.version}: <span data-testid="notice-version-${kind}">${esc(n.version)}</span></p>
${paras}
  </section>`;
  });
  const draft = ofLang.every((n) => isFinal(n.version)) ? "" : `  <p class="notice-box" data-testid="draft-banner">${t.draft}</p>\n`;
  const content = `<div class="prose-page">
  <h1>${t.title}</h1>
  <p class="meta">${t.other}</p>
${draft}  <p class="lead">${t.intro}</p>
${blocks.join("\n")}
  <h2>${lang === "hi" ? "संपर्क" : "Contact"}</h2>
  <p>${t.contact}</p>
</div>`;
  return { path: t.path, lang, title: t.title, description: t.description, content, skip: t.skip };
}

// --- regular pages ---------------------------------------------------------------------
function readPages() {
  return readdirSync("src/pages")
    .filter((f) => f.endsWith(".html"))
    .map((f) => {
      const raw = readFileSync(join("src/pages", f), "utf8");
      const m = raw.match(/^<!--(\{.*\})-->\n/);
      if (!m) throw new Error(`${f}: missing front matter`);
      const meta = JSON.parse(m[1]);
      return { ...meta, lang: "en", content: fill(raw.slice(m[0].length), common), skip: "Skip to content" };
    });
}

// Old URLs from the 2026 site (privacy-policy.html etc.) keep working: S3 serves a tiny
// same-origin redirect page.
const REDIRECTS = {
  "/privacy-policy.html": "/privacy/",
  "/terms-of-service.html": "/terms/",
  "/account-deletion.html": "/account-deletion/",
  "/how-it-works.html": "/how-it-works/",
  "/security.html": "/security/",
  "/contact.html": "/contact/",
  "/use-cases.html": "/",
};

function write(path, html) {
  const file = join(DIST, path.endsWith("/") ? path + "index.html" : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

function main() {
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(join(DIST, "assets"), { recursive: true });
  cpSync("assets", join(DIST, "assets"), { recursive: true });
  execFileSync(
    "node_modules/.bin/tailwindcss",
    ["-i", "src/styles.css", "-o", join(DIST, "assets/site.css"), "--minify"],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  const cssHash = createHash("sha256").update(readFileSync(join(DIST, "assets/site.css"))).digest("hex").slice(0, 12);

  const pages = [...readPages(), privacyPage("en"), privacyPage("hi")];
  pages.push({
    path: "/404.html",
    lang: "en",
    title: "Page not found",
    description: "This page does not exist.",
    skip: "Skip to content",
    content: '<div class="prose-page"><h1>Page not found</h1><p>This page does not exist. Go to the <a href="/">home page</a>.</p></div>',
  });

  for (const p of pages) {
    const title = p.path === "/" ? p.title : `${p.title} · MindVault`;
    write(
      p.path,
      fill(layout, {
        lang: p.lang,
        title: esc(title),
        description: esc(p.description),
        canonical: site.origin + (p.path === "/404.html" ? "/" : p.path),
        cssHash,
        skipLabel: p.skip,
        navLinks: navLinks(p.path),
        content: p.content,
        company: esc(site.company),
        address: esc(site.address),
      }),
    );
  }
  for (const [from, to] of Object.entries(REDIRECTS)) {
    write(
      from,
      `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>Moved</title><meta http-equiv="refresh" content="0; url=${to}"><link rel="canonical" href="${site.origin}${to}"></head><body><p>This page has moved to <a href="${to}">${to}</a>.</p></body></html>\n`,
    );
  }
  const urls = pages.filter((p) => p.path !== "/404.html").map((p) => `  <url><loc>${site.origin}${p.path}</loc></url>`);
  write("/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
  write("/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${site.origin}/sitemap.xml\n`);
  console.log(`built ${pages.length} pages and ${Object.keys(REDIRECTS).length} redirects into ${DIST}/`);
}

main();
