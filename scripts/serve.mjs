// Minimal static server for dist/ that behaves like the S3 website endpoint (index.html
// for folders, 404.html for missing paths) and sends the production security headers.
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const ROOT = "dist";
const PORT = Number(process.env.PORT || 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
};
const headers = JSON.parse(readFileSync("scripts/headers.json", "utf8"));
delete headers._note;
delete headers["Strict-Transport-Security"]; // meaningless over plain http on localhost

function resolve(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath.split("?")[0])).replace(/^(\.\.[/\\])+/, "");
  let file = join(ROOT, clean);
  try {
    if (statSync(file).isDirectory()) file = join(file, "index.html");
    statSync(file);
    return file;
  } catch {
    return null;
  }
}

createServer((req, res) => {
  const file = resolve(req.url);
  const status = file ? 200 : 404;
  const path = file ?? join(ROOT, "404.html");
  res.writeHead(status, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream", ...headers });
  res.end(readFileSync(path));
}).listen(PORT, "127.0.0.1", () => console.log(`serving ${ROOT}/ on http://127.0.0.1:${PORT}`));
