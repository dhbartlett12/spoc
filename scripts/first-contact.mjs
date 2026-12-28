import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { spawnSync } from "node:child_process";

const sim = spawnSync("npx", ["tsx", "-e", `
import { newGame } from "./src/game/setup.ts";
import { autoplay } from "./src/game/turn.ts";
import { human, updateAllContacts } from "./src/game/model.ts";

const errors = [];
for (const seed of ["play", "ledger", "fortseed"]) {
  const g = newGame(seed, "franks", "normal");
  const notes = new Set();
  const byName = new Map();
  for (let i = 0; i < 40; i++) {
    autoplay(g, 1);
    updateAllContacts(g);
    updateAllContacts(g);
    for (const line of g.log) {
      if (!line.text.startsWith("First contact with ")) continue;
      const id = line.id ?? line.text + ":" + line.turn;
      if (notes.has(id)) continue;
      notes.add(id);
      const name = line.text.replace(/^First contact with /, "").replace(/\\. Open Foreign.*$/, "");
      byName.set(name, (byName.get(name) ?? 0) + 1);
    }
  }
  const you = human(g);
  const keys = (g.contacts ?? []).map((row) => row.key);
  if (new Set(keys).size !== keys.length) errors.push(seed + " recorded a duplicate contact pair");
  const humanPairs = (g.contacts ?? []).filter((row) => row.a === you.id || row.b === you.id);
  for (const id of you.met) {
    const key = you.id < id ? you.id + "|" + id : id + "|" + you.id;
    const hits = humanPairs.filter((row) => row.key === key).length;
    if (hits !== 1) errors.push(seed + " pair " + key + " recorded " + hits + " times");
  }
  for (const [name, n] of byName) {
    if (n !== 1) errors.push(seed + " logged first contact with " + name + " " + n + " times");
  }
  if (!humanPairs.length) errors.push(seed + " made no first contact in 40 turns");
  console.log("sim", seed, "pairs", humanPairs.length, "met", you.met.length);
}
if (errors.length) {
  console.error(errors.join("\\n"));
  process.exit(1);
}
console.log("first contact sim ok");
`], { encoding: "utf8", cwd: new URL("..", import.meta.url).pathname });
if (sim.status !== 0) {
  process.stderr.write(sim.stdout || "");
  process.stderr.write(sim.stderr || "");
  process.exit(sim.status ?? 1);
}
process.stdout.write(sim.stdout || "");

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
  s.listen(4266, "127.0.0.1", () => resolve(s));
});
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://127.0.0.1:4266/", { waitUntil: "networkidle" });
await page.evaluate(() => window.__spoc.begin("franks", "play", "normal"));
await page.waitForTimeout(200);
await page.evaluate(() => window.__spoc.found());

const popups = [];
const seen = new Set();
const opened = [];
async function drainContacts() {
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(40);
    const st = await page.evaluate(() => ({
      popup: !!document.querySelector(".contactask"),
      notes: [...document.querySelectorAll(".sidenote")].map((el) => ({ key: el.dataset.id, nation: el.dataset.nation, text: el.querySelector(".sidenotelabel")?.textContent ?? "" })),
      turn: window.__spoc.game()?.turn ?? 0,
    }));
    if (st.popup) errors.push("turn " + st.turn + ": floating .contactask popup appeared");
    for (const n of st.notes) {
      if (seen.has(n.key)) errors.push("turn " + st.turn + ": side notification " + n.key + " shown again after dismissal");
    }
    const fresh = st.notes.filter((n) => !seen.has(n.key));
    if (!fresh.length) return;
    for (const n of fresh) {
      seen.add(n.key);
      if (!/^Met .+/.test(n.text)) errors.push("side notification label was " + n.text);
      popups.push({ turn: st.turn, name: n.text.replace(/^Met /, ""), key: n.key, nation: n.nation });
    }
    const target = fresh[0];
    const btn = await page.$('.sidenote[data-id="' + target.key + '"]');
    const box = btn && (await btn.boundingBox());
    if (box) {
      await page.mouse.move(box.x + 20, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(110);
      await page.mouse.up();
      await page.waitForTimeout(120);
    }
    const after = await page.evaluate((key) => {
      const g = window.__spoc.game();
      const row = (g.contacts ?? []).find((c) => c.key === key);
      const other = row ? (row.a === g.humanId ? row.b : row.a) : null;
      const name = g.players.find((p) => p.id === other)?.stateName ?? "";
      const lead = document.querySelector(".diplolead")?.textContent ?? "";
      const title = [...document.querySelectorAll("h2")].some((h) => (h.textContent ?? "").includes("Diplomacy"));
      return { ack: (g.contactAck ?? []).includes(key), still: !!document.querySelector('.sidenote[data-id="' + key + '"]'), diplo: title && !!name && lead.includes(name), name };
    }, target.key);
    if (!after.ack || after.still) errors.push("left-click on side notification did not dismiss it");
    if (!after.diplo) errors.push("left-click on side notification did not open Diplomacy on " + after.name);
    opened.push(after.name);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(100);
    await page.evaluate(() => { const c = document.querySelector('#modal button[data-act=close], .overlay button[data-act=close]'); if (c) c.click(); });
    await page.waitForTimeout(80);
    for (const n of fresh.slice(1)) {
      const el = await page.$('.sidenote[data-id="' + n.key + '"]');
      const bb = el && (await el.boundingBox());
      if (!bb) { errors.push("badge " + n.key + " missing before right-click"); continue; }
      await page.mouse.click(bb.x + 20, bb.y + bb.height / 2, { button: "right" });
      await page.waitForTimeout(100);
      const gone = await page.evaluate((key) => !document.querySelector('.sidenote[data-id="' + key + '"]') && (window.__spoc.game().contactAck ?? []).includes(key), n.key);
      if (!gone) errors.push("right-click did not dismiss side notification " + n.key);
    }
    return;
  }
}

await drainContacts();
for (let i = 0; i < 40; i++) {
  const result = await page.evaluate(() => window.__spoc.playHuman());
  if (result?.error) errors.push(result.error);
  await drainContacts();
}

const counts = new Map();
for (const row of popups) counts.set(row.name, (counts.get(row.name) ?? 0) + 1);
for (const [name, n] of counts) {
  if (n !== 1) errors.push(`popup for ${name} appeared ${n} times`);
}
const state = await page.evaluate(() => {
  const g = window.__spoc.game();
  const you = g.players[0];
  const pairs = (g.contacts ?? []).filter((row) => row.a === you.id || row.b === you.id);
  return { turn: g.turn, met: you.met.length, pairs: pairs.length, ack: (g.contactAck ?? []).length, names: pairs.map((row) => {
    const otherId = row.a === you.id ? row.b : row.a;
    return g.players.find((p) => p.id === otherId)?.stateName ?? otherId;
  }) };
});
if (state.pairs !== state.met) errors.push(`contact pairs ${state.pairs} != met ${state.met}`);
for (const name of state.names) {
  if ((counts.get(name) ?? 0) !== 1) errors.push(`met ${name} but side notification count was ${counts.get(name) ?? 0}`);
}
if (!popups.length) errors.push("no first-contact side notification appeared");
if (!opened.length) errors.push("no side notification was opened");
console.log(JSON.stringify({ popups, opened, state }));

await browser.close();
server.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`first contact ok side notifications ${popups.length}`);
