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
  s.listen(4225, "127.0.0.1", () => resolve(s));
});
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome-stable", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://127.0.0.1:4225/", { waitUntil: "networkidle" });
await page.evaluate(() => window.__spoc.begin("franks", "play", "normal"));
await page.waitForTimeout(300);

async function firstChoice() {
  return page.evaluate(() => {
    const ruin = document.querySelector(".ruinask button[data-act=ruin]");
    if (ruin) { ruin.click(); return "ruin"; }
    const herd = document.querySelector(".herdask button[data-act=herd]");
    if (herd) { herd.click(); return "herd"; }
    const contact = document.querySelector(".contactask button[data-act=contact-close]");
    if (contact) { contact.click(); return "contact"; }
    const refuse = document.querySelector(".warask button[data-act=reject], .warask button[data-act=war-no], .warask button[data-act=accept]");
    if (refuse) { refuse.click(); return "modal"; }
    const screenTech = document.querySelector(".tech.pick, .tech:not(.lock):not(.on)");
    if (screenTech && document.querySelector(".techwrap")) { screenTech.click(); return "tech"; }
    const suggest = document.querySelector(".cityhud button[data-act=suggest]");
    if (suggest) { suggest.click(); return "city"; }
    const choice = document.querySelector(".overlay button[data-act=policy]:not(.locked), .overlay button[data-act=defer], .overlay button[data-act=charter], .overlay button[data-act=ruin]");
    if (choice) { choice.click(); return choice.getAttribute("data-act") || "choice"; }
    if (document.querySelector(".overlay")) {
      document.querySelector(".overlay button[data-act=close], .overlay .closex")?.click();
      return "close";
    }
    const unitAct = document.querySelector(".unitpanel button[data-act=found], .unitpanel button[data-act=skip]");
    if (unitAct) { unitAct.click(); return unitAct.getAttribute("data-act") || "unit"; }
    return "";
  });
}

let lastTurn = 0;
let stalls = 0;
for (let step = 0; step < 1600; step++) {
  const state = await page.evaluate(() => {
    const g = window.__spoc.game();
    const button = document.querySelector("button.enter")?.textContent ?? "";
    const prompt = document.querySelector(".clerk")?.textContent ?? "";
    return { turn: g?.turn ?? 0, button, prompt, screenOpen: !!document.querySelector(".overlay, .cityhud, .warask, .ruinask, .contactask, .herdask") };
  });
  if (state.turn >= 60) break;
  const acted = await firstChoice();
  if (!acted) await page.keyboard.press("Enter");
  await page.waitForTimeout(15);
  const after = await page.evaluate(() => window.__spoc.game()?.turn ?? 0);
  if (after === lastTurn) stalls += 1;
  else { stalls = 0; lastTurn = after; }
  if (stalls > 24) {
    errors.push(`stalled at turn ${after}, button "${state.button}", prompt "${state.prompt}"`);
    break;
  }
}
const end = await page.evaluate(() => window.__spoc.game()?.turn ?? 0);
if (end < 60) errors.push(`enter drive reached turn ${end}, expected 60`);
await browser.close();
server.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`enter drive ok turns ${end}`);
