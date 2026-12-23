import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const root = new URL("../dist", import.meta.url).pathname;
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
const server = await new Promise((resolve) => {
  const s = createServer((req, res) => {
    const url = (req.url || "/").split("?")[0];
    const path = join(root, url === "/" ? "index.html" : url.replace(/^\//, ""));
    if (!existsSync(path)) { res.writeHead(404); res.end("missing"); return; }
    res.writeHead(200, { "content-type": mime[extname(path)] || "application/octet-stream" });
    res.end(readFileSync(path));
  });
  s.listen(4218, "127.0.0.1", () => resolve(s));
});
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
await page.goto("http://127.0.0.1:4218/", { waitUntil: "networkidle" });
const entries = await page.evaluate(() => window.__spoc.warmArt());
const dir = join(root, "art/atlas");
mkdirSync(dir, { recursive: true });
const manifest = [];
for (const entry of entries) {
  const name = entry.key.replace(/[^a-z0-9]+/gi, "_") + ".png";
  const b64 = entry.png.split(",")[1];
  writeFileSync(join(dir, name), Buffer.from(b64, "base64"));
  manifest.push({ key: entry.key, file: name });
}
writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
console.log(`baked ${manifest.length} sprites`);
await browser.close();
server.close();
