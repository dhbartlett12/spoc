import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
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
  s.listen(4202, "127.0.0.1", () => resolve(s));
});
mkdirSync("/opt/cursor/artifacts", { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://127.0.0.1:4202/", { waitUntil: "networkidle" });
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-picker.png" });
await page.evaluate(() => window.__spoc.begin("franks", "play", "normal"));
await page.waitForTimeout(400);
await page.evaluate(() => window.__spoc.found());
await page.waitForTimeout(700);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-settle-mid.png" });
await page.waitForTimeout(1200);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-hud.png" });
await page.mouse.move(640, 400);
await page.waitForTimeout(250);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-hover.png" });
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-minimap.png", clip: { x: 980, y: 430, width: 290, height: 360 } });
await page.evaluate(() => window.__spoc.open("city"));
await page.waitForTimeout(250);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-city.png" });
await page.evaluate(() => window.__spoc.open("treasury"));
await page.waitForTimeout(200);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-treasury.png" });
await page.evaluate(() => window.__spoc.open("diplo"));
await page.waitForTimeout(200);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-diplo.png" });
await page.evaluate(() => window.__spoc.open("regime"));
await page.waitForTimeout(200);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-regime.png" });
await page.evaluate(() => window.__spoc.open("people"));
await page.waitForTimeout(200);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-people.png" });

const looks = [
  ["latins", "spoc-city-med.png"],
  ["franks", "spoc-city-north.png"],
  ["scythians", "spoc-city-steppe.png"],
  ["han", "spoc-city-east.png"],
  ["mande", "spoc-city-africa.png"],
];
for (const [tribe, file] of looks) {
  await page.evaluate((id) => {
    window.__spoc.begin(id, "play", "small");
    window.__spoc.found();
    window.__spoc.pose("city", "walls,temple,market");
  }, tribe);
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `/opt/cursor/artifacts/${file}` });
}

await page.evaluate(() => {
  window.__spoc.begin("franks", "play", "small");
  window.__spoc.found();
  window.__spoc.pose("grow", 1);
});
await page.waitForTimeout(1600);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-city-size1.png" });
await page.evaluate(() => window.__spoc.pose("grow", 14));
await page.waitForTimeout(300);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-city-large.png" });

const eras = [
  [1, "spoc-era-tribal.png"],
  [40, "spoc-era-ancient.png"],
  [90, "spoc-era-classical.png"],
  [140, "spoc-era-medieval.png"],
  [190, "spoc-era-earlymodern.png"],
  [230, "spoc-era-industrial.png"],
  [280, "spoc-era-modern.png"],
];
for (const [turn, file] of eras) {
  await page.evaluate((t) => {
    window.__spoc.pose("city", "walls,temple,castle,market,harbor");
    window.__spoc.pose("era", t);
    window.__spoc.pose("grow", 10);
  }, turn);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `/opt/cursor/artifacts/${file}` });
}

await page.evaluate(() => window.__spoc.pose("grow", 8));
await page.mouse.wheel(0, -400);
await page.waitForTimeout(200);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-terrain.png" });
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-map.png" });

console.log(errors.length ? errors.join("\n") : "ui shots ok");
await browser.close();
server.close();
