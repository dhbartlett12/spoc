import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { extname, join } from "node:path";

const root = new URL("../dist", import.meta.url).pathname;
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".ogg": "audio/ogg" };
const server = await new Promise((resolve) => {
  const s = createServer((req, res) => {
    const url = (req.url || "/").split("?")[0];
    const path = join(root, url === "/" ? "index.html" : url.replace(/^\//, ""));
    if (!existsSync(path)) { res.writeHead(404); res.end("missing"); return; }
    res.writeHead(200, { "content-type": mime[extname(path)] || "application/octet-stream" });
    res.end(readFileSync(path));
  });
  s.listen(4295, "127.0.0.1", () => resolve(s));
});
const errors = [];
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto("http://127.0.0.1:4295/", { waitUntil: "networkidle" });
await page.click("[data-act=setup]");
await page.selectOption("#mapsize", "small");
await page.evaluate(() => {
  const el = document.getElementById("mapsize");
  if (el) el.dispatchEvent(new Event("input", { bubbles: true }));
});
await page.click("[data-act=begin]");
await page.waitForSelector(".topbar", { timeout: 20000 });
await page.evaluate(() => window.__spoc.found());
await page.waitForTimeout(200);
const banner = await page.locator(".clerk").innerText().catch(() => "");
if (/Scouts explore|Settlers can|Workers build/.test(banner)) errors.push(`help text on banner: ${banner}`);
let last = 0;
let stuck = 0;
let result = null;
for (let i = 0; i < 340; i++) {
  result = await page.evaluate(() => window.__spoc.playHuman());
  if (result?.victory) break;
  if (!result || result.turn === last) stuck += 1;
  else stuck = 0;
  last = result?.turn ?? last;
  if (stuck > 3) {
    errors.push(`soft-lock at turn ${last}`);
    break;
  }
}
mkdirSync("/opt/cursor/artifacts", { recursive: true });
await page.waitForSelector(".endscreen", { timeout: 5000 }).catch(() => errors.push("end screen missing"));
await page.screenshot({ path: "/opt/cursor/artifacts/after-end.png" });
const screen = await page.locator(".endscreen").innerText().catch(() => "");
await browser.close();
server.close();
console.log(JSON.stringify({ result, screen, errors, last }));
if (errors.length || !result?.victory || !screen) process.exit(1);
