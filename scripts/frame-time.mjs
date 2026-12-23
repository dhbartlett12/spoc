import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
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
  s.listen(4214, "127.0.0.1", () => resolve(s));
});
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto("http://127.0.0.1:4214/", { waitUntil: "networkidle" });
const t0 = Date.now();
await page.evaluate(() => window.__spoc.begin("franks", "play", "normal"));
await page.waitForTimeout(200);
await page.evaluate(() => window.__spoc.found());
await page.waitForTimeout(2500);
const first = Date.now() - t0;
const stats = await page.evaluate(async () => {
  const canvas = document.querySelector("#map");
  const frames = [];
  let last = performance.now();
  let n = 0;
  await new Promise((resolve) => {
    const step = (now) => {
      frames.push(now - last);
      last = now;
      n += 1;
      const ev = new WheelEvent("wheel", { deltaY: 0, bubbles: true });
      canvas.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX: 400 + (n % 40), clientY: 360 }));
      if (n < 90) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
  const drag = [];
  const start = performance.now();
  canvas.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 2, clientX: 640, clientY: 400, pointerId: 1 }));
  for (let i = 0; i < 80; i++) {
    window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, button: 2, clientX: 640 - i * 8, clientY: 400 - i * 3, pointerId: 1 }));
    const a = performance.now();
    await new Promise((r) => requestAnimationFrame(() => r(performance.now() - a)));
    drag.push(window.__spocDraw ?? 0);
  }
  window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 2, clientX: 200, clientY: 240, pointerId: 1 }));
  const avg = drag.reduce((s, v) => s + v, 0) / drag.length;
  return { avg, max: Math.max(...drag), panMs: performance.now() - start, idleAvg: frames.slice(10).reduce((s, v) => s + v, 0) / Math.max(1, frames.length - 10) };
});
console.log(JSON.stringify({ first, ...stats }));
await browser.close();
server.close();
