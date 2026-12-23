import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";

const root = new URL("../dist", import.meta.url).pathname;
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2" };
const server = await new Promise((resolve) => {
  const s = createServer((req, res) => {
    const url = (req.url || "/").split("?")[0];
    const path = join(root, url === "/" ? "index.html" : url.replace(/^\//, ""));
    if (!existsSync(path)) { res.writeHead(404); res.end("missing"); return; }
    res.writeHead(200, { "content-type": mime[extname(path)] || "application/octet-stream" });
    res.end(readFileSync(path));
  });
  s.listen(4234, "127.0.0.1", () => resolve(s));
});
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto("http://127.0.0.1:4234/", { waitUntil: "networkidle" });
await page.evaluate(() => { window.__spoc.begin("franks", "play", "normal"); window.__spoc.found(); });
await page.waitForTimeout(500);
const rows = [];
for (let i = 0; i < 6; i++) {
  const row = await page.evaluate(() => {
    const t0 = performance.now();
    window.__spoc.turns(1);
    const sim = performance.now() - t0;
    return { turn: window.__spoc.game().turn, sim, draw: window.__spocDraw ?? 0 };
  });
  rows.push(row);
}
console.log(JSON.stringify(rows));
await browser.close();
server.close();
