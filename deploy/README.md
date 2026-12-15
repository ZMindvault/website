# Publishing the website

The site is static: `make build` writes `dist/`, which is copied to S3 and served through
Cloudflare at `mindvault.zasyaonline.com` (SPEC-15 section 2.1). These are production steps:
they go through the hosting runbook and the Founder.

## S3 bucket (static website hosting)

- Index document `index.html`, error document `404.html`. Folder URLs such as `/privacy/`
  resolve to `privacy/index.html`.
- `make deploy MV_SITE_BUCKET=<bucket>` runs `deploy/publish.sh` (clean tree only).

## Cloudflare response headers

Add one "Modify response header" rule for the hostname, setting these static headers
(values are also in `scripts/headers.json`, which the local test server sends, so every test
already runs under this policy):

| Header | Value |
| --- | --- |
| Content-Security-Policy | `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'` |
| Strict-Transport-Security | `max-age=31536000; includeSubDomains` |
| Referrer-Policy | `no-referrer` |
| X-Content-Type-Options | `nosniff` |

Also: SSL/TLS mode Full (strict) where the origin allows it, "Always use HTTPS" on, and no
Cloudflare features that inject scripts (Web Analytics, Rocket Loader, email obfuscation,
Zaraz). Any of those adds a third-party or inline script and breaks W15-02 and the CSP.

## After each publish

`make live-check` runs W15-10 against the live domain (security headers on every page).
Record the result in the Jira task.
