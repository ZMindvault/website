# MindVault Website – Agent Context

> Use this file to orient AI agents and developers. Keep it updated when structure or content changes.  
> **Design and constraints** are also in [.github/copilot-instructions.md](.github/copilot-instructions.md).

## Project Summary

**MindVault Website** is the static marketing and compliance site for the MindVault app. It builds trust, explains the app and its AI clearly, meets store compliance needs, and drives app installs. It is **static only**: no login, no backend, no dashboards, no tracking-heavy scripts.

- **Product**: MindVault — privacy-first, AI-powered mobile app for documents (identity, bills, health, education). Tagline: "Simply Secure. Smartly Sorted."
- **Company**: ZasyaOnline Private Limited. Domain: mindvault.zasyaonline.com
- **Stack**: Static HTML, Tailwind (CDN), Inter font, Material Icons. No build step; no Node/package.json.
- **Hosting**: AWS S3 static website (paths must work without a server; no dynamic routing).

## Non-Goals (Do Not Add)

- Login or authentication
- Dashboards or user accounts
- Backend APIs or server-side rendering
- Tracking-heavy scripts, ads, aggressive popups
- Data collection forms (except contact email link)

## Repo Layout

```
mindvault-website/
├── index.html              # Home / Features
├── how-it-works.html
├── use-cases.html
├── security.html           # Security & privacy
├── privacy-policy.html
├── terms-of-service.html
├── account-deletion.html
├── contact.html
├── assets/
│   ├── css/
│   ├── images/
│   └── (optional js/)
├── .github/
│   └── copilot-instructions.md   # Design, UX, compliance, deployment
├── README.md
└── AGENTS.md               # This file
```

## Conventions

- **Design**: Clean, minimal, calm. White/light background. Blue & green palette (primary #0ea5e9, secondary #10b981). Mobile-first, accessible (semantic HTML, contrast, alt text, keyboard access).
- **Content**: Match approved MindVault copy. No exaggerated AI or medical/financial advice claims. Emphasize user control, encryption, transparency; AI as assistive, not authoritative.
- **Tech**: Relative paths (S3). No inline secrets. No analytics by default. No third-party embeds without approval. Vanilla CSS or Tailwind; keep files small and readable.
- **Legal**: Privacy policy, terms, account-deletion page must be plain, readable, complete; account deletion clearly accessible.

## Quick Reference

- **Tailwind**: CDN with `plugins=forms,typography`; custom theme in page script (primary, secondary, dark mode, hero-glow).
- **Nav**: Same header/footer pattern across pages; links to index, how-it-works, security, use-cases; "Get the App" CTA; mobile menu button.
- **Dark mode**: `class`-based (e.g. `dark:bg-background-dark`).

## Related Repos

- **mindvault-native** — Mobile app
- **mindvault-backend** — Core API
- **mindvault-admin** — Admin panel

## Key Docs

- [.github/copilot-instructions.md](.github/copilot-instructions.md) — Goals, non-goals, technical constraints, design/UX, sitemap, content and compliance rules, deployment.
