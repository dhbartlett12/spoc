import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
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
  s.listen(4311, "127.0.0.1", () => resolve(s));
});
const errors = [];
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto("http://127.0.0.1:4311/", { waitUntil: "networkidle" });
await page.click("[data-act=setup]");
await page.click("[data-act=begin]");
await page.waitForSelector(".topbar", { timeout: 20000 });
await page.evaluate(() => window.__spoc.found());
const marks = {};
let combats = 0;
let dead = 0;
let prevUnits = 0;
for (let i = 0; i < 110; i++) {
  const snap = await page.evaluate(() => {
    const g = window.__spoc.game();
    const p = g.players.find((x) => x.id === g.humanId);
    const before = g.units.length;
    const idleUnits = g.units.filter((u) => u.ownerId === p.id && u.moves > 0 && !u.sleep && u.fortify <= 0).length;
    const idleCity = g.cities.some((c) => c.ownerId === p.id && c.queue.length === 0);
    const result = window.__spoc.playHuman();
    const after = window.__spoc.game();
    const you = after.players.find((x) => x.id === after.humanId);
    const led = window.__spoc.ledger ? window.__spoc.ledger() : null;
    return {
      turn: after.turn,
      cities: after.cities.filter((c) => c.ownerId === you.id).length,
      gold: you.gold,
      mood: you.mind?.meters?.mood ?? null,
      units: after.units.length,
      lost: before - after.units.length,
      result,
      led,
      idleUnits,
      idleCity,
      research: p.research,
    };
  });
  if (snap.result?.error) errors.push(snap.result.error);
  combats = await page.evaluate(() => window.__spoc.game().combats ?? 0);
  if (!snap.idleUnits && !snap.idleCity && snap.research) dead += 1;
  prevUnits = snap.units;
  if ([25, 50, 75, 100].includes(snap.turn)) {
    const net = await page.evaluate(() => {
      const g = window.__spoc.game();
      const p = g.players.find((x) => x.id === g.humanId);
      return { gold: Math.round(p.gold), cities: g.cities.filter((c) => c.ownerId === p.id).length };
    });
    marks[snap.turn] = { cities: snap.cities, gold: Math.round(snap.gold), mood: snap.mood == null ? null : Math.round(snap.mood), combats, net };
  }
  if (snap.turn >= 100) break;
}
const idle = await page.evaluate(() => {
  const g = window.__spoc.game();
  return { turn: g.turn, log: g.log.filter((l) => /demand|declares war|camp|Ruin|Village|Quest/.test(l.text)).slice(0, 12).map((l) => `${l.turn}: ${l.text}`) };
});
await browser.close();
server.close();
console.log(JSON.stringify({ marks, combats, dead, idle, errors }, null, 2));
if (errors.length) process.exit(1);
