import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";

const out = process.argv[2];
const root = "/agent/repos/tmp-7889072570bea7d1/dist";
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
const server = await new Promise((resolve) => {
  const s = createServer((req, res) => {
    const url = (req.url || "/").split("?")[0];
    const path = join(root, url === "/" ? "index.html" : url.replace(/^\//, ""));
    if (!existsSync(path)) { res.writeHead(404); res.end("missing"); return; }
    res.writeHead(200, { "content-type": mime[extname(path)] || "application/octet-stream" });
    res.end(readFileSync(path));
  });
  s.listen(4211, "127.0.0.1", () => resolve(s));
});
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://127.0.0.1:4211/", { waitUntil: "networkidle" });
await page.evaluate(() => window.__spoc.begin("franks", "play", "small"));
await page.waitForTimeout(500);
const view = await page.evaluate(() => {
  const g = window.__spoc.game();
  const u = g.units.find((x) => x.ownerId === g.humanId && x.kind === "settler");
  return { q: u.q, r: u.r, turn: g.turn };
});
await page.evaluate(() => window.__spoc.found());
await page.waitForTimeout(1800);
await page.evaluate(() => {
  window.__spoc.pose("grow", 6);
  window.__spoc.pose("era", 40);
});
await page.waitForTimeout(400);
await page.screenshot({ path: out });
console.log(JSON.stringify({ view, errors, out }));
await browser.close();
server.close();
