// Export the app's notice texts to content/notices.json (SPEC-15 2.1: notice pages are
// generated from the app's notice source, so the website and the app cannot disagree).
//
// Source of truth: mindvault-ios Packages/Onboarding/Sources/Onboarding/Notices.swift
// (NoticeCatalog). The app keeps its notices in Swift, not a String Catalog, so this
// script reads the Swift literals directly.
//
// Usage:
//   node scripts/export-notices.mjs --ios ../mindvault-ios           # write content/notices.json
//   node scripts/export-notices.mjs --ios ../mindvault-ios --check   # fail if it differs
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const NOTICES_PATH = "Packages/Onboarding/Sources/Onboarding/Notices.swift";
const OUT = resolve("content/notices.json");

function arg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

// Swift multiline string literal: the closing delimiter's indentation is removed from
// every line; a trailing backslash would join lines (not used in the notices, rejected).
function swiftMultiline(raw) {
  const lines = raw.split("\n");
  const closing = lines.pop();
  if (!/^\s*$/.test(closing)) throw new Error("unexpected text before closing delimiter");
  const indent = closing.length;
  return lines
    .map((line) => {
      if (line.trim() === "") return "";
      if (!line.startsWith(" ".repeat(indent))) throw new Error(`line not indented: ${line}`);
      if (line.endsWith("\\")) throw new Error("line continuation not supported");
      return line.slice(indent);
    })
    .join("\n");
}

export function parseNotices(swift) {
  const re =
    /Notice\(kind: \.(\w+), language: \.(\w+), version: "([^"]+)", title: "([^"]*)", body: """\n([\s\S]*?)"""\)/g;
  const notices = [];
  for (const m of swift.matchAll(re)) {
    const [, kind, language, version, title, body] = m;
    if (/\\\(|\\[nt"]/.test(title + body)) throw new Error(`escape or interpolation in ${version}`);
    notices.push({
      kind: kind === "crashReports" ? "crash" : kind,
      language: language === "english" ? "en" : language === "hindi" ? "hi" : language,
      version,
      title,
      paragraphs: swiftMultiline(body).split(/\n\n+/).map((p) => p.trim()).filter(Boolean),
    });
  }
  if (notices.length === 0) throw new Error("no notices found");
  return notices;
}

function main() {
  const ios = arg("--ios");
  if (!ios) {
    console.error("usage: export-notices.mjs --ios <path to mindvault-ios> [--check]");
    process.exit(2);
  }
  const swift = readFileSync(join(ios, NOTICES_PATH), "utf8");
  let commit = "unknown";
  try {
    commit = execFileSync("git", ["-C", ios, "log", "-1", "--format=%H", "--", NOTICES_PATH], {
      encoding: "utf8",
    }).trim();
  } catch {
    /* not a git checkout */
  }
  const data = {
    source: { repo: "ZMindvault/mindvault-ios", path: NOTICES_PATH, commit },
    notices: parseNotices(swift),
  };
  const text = JSON.stringify(data, null, 2) + "\n";
  if (process.argv.includes("--check")) {
    const current = JSON.parse(readFileSync(OUT, "utf8"));
    const same = JSON.stringify(current.notices) === JSON.stringify(data.notices);
    if (!same) {
      console.error("content/notices.json differs from the app's notices: run make notices IOS=<path>");
      process.exit(1);
    }
    console.log(`notices match the app (${data.notices.map((n) => n.version).join(", ")})`);
    return;
  }
  writeFileSync(OUT, text);
  console.log(`wrote ${OUT}: ${data.notices.map((n) => n.version).join(", ")}`);
}

main();
