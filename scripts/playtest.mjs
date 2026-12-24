import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { extname, join } from "node:path";

const turns = Number(process.argv[2] || 300);
const size = process.argv[3] || "normal";
const root = new URL("../dist", import.meta.url).pathname;
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".ogg": "audio/ogg", ".md": "text/markdown" };

function serve() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const url = (req.url || "/").split("?")[0];
      const path = join(root, url === "/" ? "index.html" : url.replace(/^\//, ""));
      if (!existsSync(path)) {
        res.writeHead(404);
        res.end("missing");
        return;
      }
      res.writeHead(200, { "content-type": mime[extname(path)] || "application/octet-stream" });
      res.end(readFileSync(path));
    });
    server.listen(4197, "127.0.0.1", () => resolve(server));
  });
}

const errors = [];
const server = await serve();
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (err) => errors.push(String(err)));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
await page.goto("http://127.0.0.1:4197/", { waitUntil: "networkidle" });
const title = await page.locator("text=Start Game").count();
if (!title) errors.push("tribe picker did not render");
await page.evaluate((mapSize) => window.__spoc.begin("franks", "play", mapSize), size);
await page.waitForTimeout(400);
await page.evaluate(() => window.__spoc.found());
await page.waitForTimeout(200);
const perf = await page.evaluate(() => window.__spoc.renderPerf());
console.log(JSON.stringify({ render: perf }));
if (!(perf.firstFrameMs > 0) || perf.firstFrameMs > 3000) errors.push(`first frame ${Math.round(perf.firstFrameMs)}ms, expected under 3000`);
if (perf.worstChunkMs > 120) errors.push(`worst chunk paint ${Math.round(perf.worstChunkMs)}ms, expected under 120`);
const started = await page.evaluate(() => {
  const g = window.__spoc.game();
  return g ? { turn: g.turn, players: g.players.length, w: g.w } : null;
});
if (!started) errors.push("game did not start");
if (size === "normal" && started && (started.w !== 144 || started.players !== 30)) errors.push(`expected Normal 144 with 30 tribes, got ${started.w} and ${started.players}`);
mkdirSync("/opt/cursor/artifacts", { recursive: true });
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-hud.png" });
let last = started?.turn ?? 0;
let stuck = 0;
let slowest = 0;
const eraLog = [];
const eraEnds = [30, 50, 75, 100, 120, 170, 200, 215, 260, 300];
for (let i = 0; i < turns; i++) {
  const state = await page.evaluate(() => {
    const api = window.__spoc;
    const g = api.game();
    if (!g || g.victory) return { done: true, turn: g?.turn ?? 0, gold: 0, people: 0, ms: 0 };
    const t0 = performance.now();
    api.turns(1);
    const ms = performance.now() - t0;
    const next = api.game();
    const you = next.players[0];
    const id = you.tribeId;
    let people = 0;
    for (const c of next.cities) {
      const mix = c.realm?.mix;
      if (mix?.[id]) people += mix[id];
      else if (c.ownerId === you.id) people += c.pop;
    }
    const met = you.met.length;
    const aiMet = Math.max(0, ...next.players.filter((p) => p.id !== you.id).map((p) => p.met.length));
    return { done: !!next.victory, turn: next.turn, gold: you.gold, people, mood: you.mind?.meters?.mood, count: next.cities.filter((c) => c.ownerId === you.id).reduce((s, c) => s + c.pop, 0), nations: next.players.filter((p) => !p.eliminated && p.id !== "barb" && next.cities.some((c) => c.ownerId === p.id)).length, met, aiMet, ms, incomeNet: next.incomeNet, incomeDelta: next.incomeDelta, debt: you.debt };
  });
  slowest = Math.max(slowest, Math.round(state.ms ?? 0));
  if (eraEnds.includes(state.turn) || state.turn === 50 || state.turn === 100) eraLog.push({ turn: state.turn, gold: Math.round(state.gold), people: Math.round(state.people), mood: state.mood, nations: state.nations, met: state.met, aiMet: state.aiMet });
  if (state.turn === 100 && !(state.met > 0)) errors.push("player met 0 tribes by turn 100");
  if (!Number.isFinite(state.gold) || !Number.isFinite(state.people)) errors.push(`NaN meter at turn ${state.turn}`);
  if (state.incomeNet != null && state.incomeDelta !== state.incomeNet && !(state.gold === 0 && state.incomeDelta < state.incomeNet)) errors.push(`chip net ${state.incomeNet} != treasury delta ${state.incomeDelta} at turn ${state.turn}`);
  if (state.gold < -50) errors.push(`treasury collapsed below -50 at turn ${state.turn}`);
  if (state.gold > 2500) errors.push(`runaway gold ${state.gold} at turn ${state.turn}`);
  if (state.mood != null && (state.mood < 0 || state.mood > 100)) errors.push(`mood out of range at turn ${state.turn}`);
  if (state.mood === 100 && state.turn > 40) errors.push(`mood pinned at 100 on turn ${state.turn}`);
  if (state.gold > 1500) errors.push(`treasury ${Math.round(state.gold)} is past a careful few hundred at turn ${state.turn}`);
  if (state.turn === 200 && !(state.gold > 200)) errors.push(`gold ${Math.round(state.gold)} at turn 200, expected above 200`);
  if (state.turn === 300) {
    const cities = await page.evaluate(() => window.__spoc.game().cities.filter((c) => c.ownerId === window.__spoc.game().humanId).length);
    if (cities < 3) errors.push(`only ${cities} cities at turn 300, expected at least 3`);
  }
  if (state.turn === last) stuck += 1;
  else stuck = 0;
  last = state.turn;
  if (stuck > 3) {
    errors.push(`stuck at turn ${state.turn}`);
    break;
  }
  if (state.done) break;
}
await page.evaluate(() => {
  const api = window.__spoc;
  const g = api.game();
  if (!g) return;
  api.pan?.(40, 20);
});
await page.waitForTimeout(200);
const holes = await page.evaluate(() => {
  const canvas = document.querySelector("#map");
  if (!canvas) return 1;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const pix = ctx.getImageData(0, 0, w, h).data;
  let black = 0;
  for (let y = Math.floor(h * 0.2); y < h * 0.7; y += 8) {
    for (let x = Math.floor(w * 0.15); x < w * 0.7; x += 8) {
      const i = (y * w + x) * 4;
      if (pix[i] < 8 && pix[i + 1] < 8 && pix[i + 2] < 8) black += 1;
    }
  }
  return black;
});
if (holes > 0) errors.push(`black pixels in the map view after panning: ${holes}`);
await page.screenshot({ path: "/opt/cursor/artifacts/spoc-playtest.png" });
const blank = await page.evaluate(() => {
  const canvas = document.querySelector("#map");
  if (!canvas) return true;
  const ctx = canvas.getContext("2d");
  const pix = ctx.getImageData(20, 20, 8, 8).data;
  return pix.every((v, i) => i % 4 === 3 || v === 0);
});
if (blank) errors.push("map canvas looks blank");
const strip = await page.evaluate(() => {
  const api = window.__spoc;
  const before = api.game();
  if (!before) return { skipped: true, text: "no game" };
  if (before.victory?.kind === "defeat") return { skipped: true, text: before.victory.text };
  api.strip();
  api.statelessTurns(50);
  const g = api.game();
  const you = g.players[0];
  return { skipped: false, turn: g.turn, victory: g.victory?.text ?? "", stateless: !!you.mind?.stateless, eliminated: !!you.eliminated, people: you.mind?.communities?.reduce((s, c) => s + c.size, 0) ?? 0 };
});
  if (strip.skipped) errors.push(`stateless scenario skipped: ${strip.text}`);
  else {
    if (strip.victory.includes("gone") || strip.eliminated) errors.push(`stateless failed: ${strip.victory || "eliminated"}`);
    if (!strip.stateless) errors.push("losing every city did not enter stateless play");
    if (!(strip.people > 0)) errors.push("stateless people count fell to zero");
    if (strip.turn < 351) errors.push(`stateless turns stopped at ${strip.turn}`);
  }
const render = await page.evaluate(() => window.__spoc.renderPerf());
await browser.close();
server.close();
console.log(JSON.stringify({ eraLog, strip, last, slowest, render }));
if (!(render.firstFrameMs > 0) || render.firstFrameMs > 3000) errors.push(`first frame ${Math.round(render.firstFrameMs)}ms, expected under 3000`);
if (render.worstChunkMs > 120) errors.push(`worst chunk paint ${Math.round(render.worstChunkMs)}ms, expected under 120`);
if (slowest >= 600) {
  console.error(`slowest turn ${slowest}ms`);
  process.exit(1);
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`playtest ok turns ${last} slowest ${slowest}ms`);
