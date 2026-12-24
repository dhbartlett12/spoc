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
  s.listen(4255, "127.0.0.1", () => resolve(s));
});
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://127.0.0.1:4255/", { waitUntil: "networkidle" });

await page.click("button[data-act=setup]");
await page.waitForTimeout(100);
await page.click("#seed");
await page.keyboard.type("z");
const focused = await page.evaluate(() => ({ id: document.activeElement?.id ?? "", value: document.getElementById("seed")?.value ?? "" }));
if (focused.id !== "seed") errors.push(`seed field focus after one click was ${focused.id || "none"}`);
if (!focused.value.endsWith("z")) errors.push(`seed field did not take typed text after one click: ${focused.value}`);

const seeds = ["checker2", "play", "alpha", "ledger", "fortseed"];
const required = {
  checker2: [49],
  play: [18, 55, 67],
  alpha: [10, 92, 120],
};
const seenRequired = new Set();

function chipNumber(text) {
  const n = Number(String(text ?? "").replace("+", "").trim());
  return Number.isFinite(n) ? n : null;
}

for (const seed of seeds) {
  await page.evaluate((s) => window.__spoc.begin("franks", s, "normal"), seed);
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__spoc.found());
  if (seed === "fortseed") {
    await page.evaluate(() => {
      const g = window.__spoc.game();
      const city = g.cities.find((c) => c.ownerId === g.humanId);
      const tile = g.tiles.find((t) => t.q === city.q + 1 && t.r === city.r) ?? g.tiles.find((t) => t.ownerId === g.humanId && (t.q !== city.q || t.r !== city.r));
      if (tile) {
        tile.ownerId = g.humanId;
        tile.improvement = "fort";
      }
    });
  }
  for (let turn = 0; turn < 150; turn++) {
    const before = await page.evaluate(() => {
      const g = window.__spoc.game();
      const p = g.players.find((x) => x.id === g.humanId);
      return { turn: g.turn, gold: p.gold, done: !!g.victory, cities: g.cities.filter((c) => c.ownerId === g.humanId).length, tax: p.tax };
    });
    if (before.done) break;
    await page.waitForTimeout(40);
    const start = await page.evaluate(() => ({ chip: document.querySelector(".topbar .ychip small")?.textContent ?? "", fresh: window.__spoc.forecastNet() }));
    const startShown = chipNumber(start.chip);
    if (startShown !== start.fresh) errors.push(`${seed} turn ${before.turn}: chip at turn start ${startShown} != forecast ${start.fresh}`);
    const step = await page.evaluate(() => window.__spoc.actHuman());
    if (step?.error) { errors.push(`${seed}: ${step.error}`); break; }
    await page.waitForTimeout(40);
    const seen = await page.evaluate(() => {
      const g = window.__spoc.game();
      const chip = document.querySelector(".topbar .ychip small")?.textContent ?? "";
      return { turn: g.turn, chip, stored: g.chipNet, cities: g.cities.filter((c) => c.ownerId === g.humanId).length, tax: g.players.find((x) => x.id === g.humanId).tax };
    });
    const shown = chipNumber(seen.chip);
    if (shown == null) errors.push(`${seed} turn ${before.turn}: gold chip was not visible`);
    const ended = await page.evaluate(() => window.__spoc.finishTurn());
    if (ended?.error) { errors.push(`${seed}: ${ended.error}`); break; }
    const after = await page.evaluate(() => {
      const g = window.__spoc.game();
      const p = g.players.find((x) => x.id === g.humanId);
      const log = g.log.filter((line) => line.turn >= g.turn - 1).map((line) => line.text).join(" | ");
      return { turn: g.turn, gold: p.gold, net: g.incomeNet, delta: g.incomeDelta, log };
    });
    const applied = after.delta;
    if (shown !== applied && !(after.gold === 0 && applied < shown)) {
      const eventGold = [...after.log.matchAll(/([+-]\d+) gold|Half the cost returned|tribute not paid/g)].length;
      const cause = eventGold ? after.log : "no gold event in the log";
      if (!eventGold) errors.push(`${seed} turn ${before.turn}: chip ${shown} != applied ${applied}. net ${after.net}. cities ${before.cities}->${seen.cities}. tax ${before.tax}->${seen.tax}. cause: ${cause}`);
      else console.log(`${seed} turn ${before.turn}: chip ${shown} != applied ${applied}. cause: ${cause}`);
      if (errors.length > 12) break;
    }
    if ((required[seed] ?? []).includes(before.turn)) {
      seenRequired.add(`${seed}:${before.turn}`);
      console.log(`${seed} turn ${before.turn}: chip ${shown} applied ${applied} cities ${before.cities}->${seen.cities} tax ${before.tax}->${seen.tax}`);
    }
  }
}

for (const [seed, turns] of Object.entries(required)) {
  for (const turn of turns) {
    if (!seenRequired.has(`${seed}:${turn}`)) errors.push(`ledger did not check ${seed} turn ${turn}`);
  }
}

await browser.close();
server.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("gold ledger ok");
