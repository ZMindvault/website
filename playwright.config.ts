import { defineConfig, devices } from "@playwright/test";

// SPEC-15 section 5.1. `make check` runs every project. MV_BROWSERS limits the browsers
// (for example "chromium" on a machine without WebKit); the check report says which ran.
// Tests tagged @launch are launch-only gates (`make launch-check`); @live runs against the
// deployed site (`make live-check`).
const PORT = 4173;
const live = process.env.MV_LIVE_URL;
const browsers = (process.env.MV_BROWSERS ?? "chromium,webkit").split(",");

const all = [
  { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  { name: "webkit", use: { ...devices["Desktop Safari"] } },
  { name: "mobile-chromium", use: { ...devices["iPhone 15"], defaultBrowserType: "chromium" as const } },
  { name: "mobile-webkit", use: { ...devices["iPhone 15"] } },
];

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  grep: live ? /@live/ : undefined,
  grepInvert: live ? undefined : process.env.MV_LAUNCH ? /@live/ : /@launch|@live/,
  use: { baseURL: live ?? `http://127.0.0.1:${PORT}`, trace: "off" },
  projects: all.filter((p) => browsers.some((b) => p.name.endsWith(b))),
  webServer: live
    ? undefined
    : { command: `node scripts/serve.mjs`, port: PORT, env: { PORT: String(PORT) }, reuseExistingServer: false },
});
