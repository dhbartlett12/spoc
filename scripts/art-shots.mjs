import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const root = new URL("../dist", import.meta.url).pathname;
const out = "/opt/cursor/artifacts";
mkdirSync(out, { recursive: true });
mkdirSync("/tmp/artcheck", { recursive: true });
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
const server = await new Promise((resolve) => {
  const s = createServer((req, res) => {
    const url = (req.url || "/").split("?")[0];
    const path = join(root, url === "/" ? "index.html" : url.replace(/^\//, ""));
    if (!existsSync(path)) { res.writeHead(404); res.end("missing"); return; }
    res.writeHead(200, { "content-type": mime[extname(path)] || "application/octet-stream" });
    res.end(readFileSync(path));
  });
  s.listen(4222, "127.0.0.1", () => resolve(s));
});
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto("http://127.0.0.1:4222/", { waitUntil: "networkidle" });

async function sheet(files, dest, cols) {
  const bufs = files.map((f) => readFileSync(f).toString("base64"));
  const data = await page.evaluate(async ({ bufs, cols }) => {
    const imgs = await Promise.all(bufs.map((b) => new Promise((res) => {
      const im = new Image();
      im.onload = () => res(im);
      im.src = "data:image/png;base64," + b;
    })));
    const w = 420;
    const h = 280;
    const rows = Math.ceil(imgs.length / cols);
    const c = document.createElement("canvas");
    c.width = cols * w;
    c.height = rows * h;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#101410";
    ctx.fillRect(0, 0, c.width, c.height);
    imgs.forEach((im, i) => {
      const sx = Math.max(0, im.width / 2 - 170);
      const sy = Math.max(0, im.height / 2 - 150);
      ctx.drawImage(im, sx, sy, 340, 280, (i % cols) * w, Math.floor(i / cols) * h, w, h);
    });
    return c.toDataURL("image/png");
  }, { bufs, cols });
  writeFileSync(dest, Buffer.from(data.split(",")[1], "base64"));
}

const looks = [
  ["latins", "med", "spoc-city-med.png"],
  ["franks", "north", "spoc-city-north.png"],
  ["scythians", "steppe", "spoc-city-steppe.png"],
  ["han", "east", "spoc-city-east.png"],
  ["mande", "africa", "spoc-city-africa.png"],
  ["franks", "americas", "spoc-city-americas.png"],
];
for (const [tribe, look, file] of looks) {
  await page.evaluate(({ tribe, look }) => {
    window.__spoc.begin(tribe, "play", "small");
    window.__spoc.found();
    window.__spoc.pose("look", look);
    window.__spoc.pose("city", "walls,temple,market");
    window.__spoc.pose("grow", 8);
    window.__spoc.pose("era", 90);
  }, { tribe, look });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${out}/${file}` });
}

const sizes = [];
for (const pop of [2, 5, 10, 16]) {
  await page.evaluate((pop) => {
    window.__spoc.begin("franks", "play", "small");
    window.__spoc.found();
    window.__spoc.pose("city", "walls,temple,market");
    window.__spoc.pose("era", 140);
    window.__spoc.pose("grow", pop);
  }, pop);
  await page.waitForTimeout(1500);
  const file = `/tmp/artcheck/size-${pop}.png`;
  await page.screenshot({ path: file });
  sizes.push(file);
}
await sheet(sizes, `${out}/spoc-city-sizes.png`, 4);

const eras = [];
for (const turn of [1, 40, 140, 190, 230]) {
  await page.evaluate((turn) => {
    window.__spoc.pose("era", turn);
    window.__spoc.pose("grow", 10);
    window.__spoc.pose("city", "walls,temple,castle,market");
  }, turn);
  await page.waitForTimeout(400);
  const file = `/tmp/artcheck/era-${turn}.png`;
  await page.screenshot({ path: file });
  eras.push(file);
}
await sheet(eras, `${out}/spoc-city-eras.png`, 5);

await page.evaluate(() => {
  window.__spoc.begin("franks", "play", "small");
  window.__spoc.found();
});
await page.waitForTimeout(420);
await page.screenshot({ path: `${out}/spoc-settle-1.png` });
await page.waitForTimeout(320);
await page.screenshot({ path: `${out}/spoc-settle-2.png` });
await page.waitForTimeout(320);
await page.screenshot({ path: `${out}/spoc-settle-3.png` });

await page.evaluate(() => {
  window.__spoc.begin("franks", "play", "small");
  window.__spoc.found();
});
await page.waitForTimeout(1500);
const unitPng = await page.evaluate(() => window.__spoc.poses());
writeFileSync(`${out}/spoc-unit-poses.png`, Buffer.from(unitPng.split(",")[1], "base64"));

const spot = await page.evaluate(() => {
  const g = window.__spoc.game();
  const you = g.players[0];
  for (const t of g.tiles) you.vis[t.i] = 2;
  const tiles = g.tiles;
  const near = (t, pred) => g.tiles.some((n) => Math.abs(n.q - t.q) + Math.abs(n.r - t.r) < 5 && pred(n));
  const river = tiles.find((t) => t.riverEdges && t.elev !== "mountain" && near(t, (n) => n.terrain === "coast") && near(t, (n) => n.feature === "forest") && near(t, (n) => n.elev === "hill" || n.elev === "mountain"))
    || tiles.find((t) => t.riverEdges && t.elev !== "mountain" && near(t, (n) => n.feature === "forest" || n.elev === "hill" || n.terrain === "coast"));
  const coast = tiles.find((t) => t.terrain === "coast");
  const forest = tiles.find((t) => t.feature === "forest");
  const hill = tiles.find((t) => t.elev === "hill");
  const mountain = tiles.find((t) => t.elev === "mountain");
  return { river, coast, forest, hill, mountain };
});
const focus = spot.river || spot.coast || spot.forest;
if (focus) {
  await page.evaluate((f) => window.__spoc.look(f.q, f.r, 1.7), focus);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/spoc-terrain-close.png` });
}

await page.evaluate(() => {
  window.__spoc.begin("franks", "play", "normal");
  window.__spoc.found();
  window.__spoc.turns(99);
});
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/spoc-turn100.png` });
await page.screenshot({ path: `${out}/spoc-minimap.png`, clip: { x: 980, y: 430, width: 290, height: 360 } });

console.log(JSON.stringify({ errors, spot: { river: !!spot.river, coast: !!spot.coast, forest: !!spot.forest, hill: !!spot.hill, mountain: !!spot.mountain } }));
await browser.close();
server.close();
