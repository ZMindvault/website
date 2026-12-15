import { readFileSync } from "node:fs";

export const site = JSON.parse(readFileSync("content/site.json", "utf8"));
export const notices: { kind: string; language: string; version: string }[] = JSON.parse(
  readFileSync("content/notices.json", "utf8"),
).notices;

// Every page in the sitemap the build wrote.
export const pages: string[] = [
  ...readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g),
].map((m) => m[1]);

export const redirects: Record<string, string> = {
  "/privacy-policy.html": "/privacy/",
  "/terms-of-service.html": "/terms/",
  "/account-deletion.html": "/account-deletion/",
  "/how-it-works.html": "/how-it-works/",
  "/security.html": "/security/",
  "/contact.html": "/contact/",
  "/use-cases.html": "/",
};
