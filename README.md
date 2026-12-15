# MindVault website

Static website for MindVault at https://mindvault.zasyaonline.com (SPEC-15, Confluence
116981761). Plain HTML and one compiled CSS file: no runtime JavaScript, no cookies, no
analytics, and no request to any other origin.

## Layout

| Path | What |
| --- | --- |
| `src/layout.html` | Shared page shell (header, mobile menu without JavaScript, footer) |
| `src/pages/*.html` | Page bodies; the first line is JSON front matter (path, title, description) |
| `src/styles.css` | Tailwind v4 input, compiled to `dist/assets/site.css` at build time |
| `content/site.json` | Company details, support email, grievance officer, terms status, app labels |
| `content/notices.json` | The app's notices, exported from `mindvault-ios` (never edit by hand) |
| `scripts/build.mjs` | Builds `dist/`, including `/privacy/` and `/hi/privacy/` from the notices |
| `scripts/serve.mjs` | Local server that behaves like S3 and sends the production headers |
| `e2e/` | Playwright suite W15-01..10 |
| `deploy/` | Publishing to S3 and the Cloudflare header rules |

## Commands

```sh
make install                       # dev toolchain (Tailwind CLI, Playwright, axe-core)
npx playwright install chromium webkit   # once per machine (the Mac mini)
make serve                         # http://127.0.0.1:4173
make check IOS=../mindvault-ios    # full local check -> check-report.txt
make notices IOS=../mindvault-ios  # refresh content/notices.json after a notice change
make launch-check                  # launch-only gates (fails until officer named, v1.0, terms final)
make live-check                    # W15-10 against the live domain
```

## Rules

- The privacy pages are generated from the app's notices. To change the notice, change
  `Notices.swift` in `mindvault-ios`, then run `make notices`.
- Claims on `/security/` must match the ADRs; each section carries `data-source="ADR-..."`.
- Banned words are enforced by W15-07 (see `e2e/website.spec.ts`).
- No new runtime dependency, script, font or image from another origin (W15-02 and the CSP).
