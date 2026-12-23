import {
  attackCity,
  buyFavor,
  buyItem,
  cancelRoute,
  civName,
  declareWar,
  dequeue,
  disband,
  doEmbark,
  doFortify,
  doPillage,
  doRaid,
  doSkip,
  doSleep,
  doWake,
  enqueue,
  establishRoute,
  foundCity,
  makePeace,
  needsOrders,
  orderUnit,
  previewPath,
  previewStrike,
  proposeDeal,
  queueReason,
  reachMap,
  rejectOffer,
  acceptOffer,
  adoptPolicy,
  borrow,
  repay,
  restoreTheWrit,
  setMuster,
  setResearch,
  setStance,
  setTax,
  setVice,
  startJob,
  tradeSlots,
} from "./game/actions";
import { BLDG_BY, BUILDINGS, CIV_BY, PANTHEONS, POLICIES, POLICY_BY, PROJECTS, RESOURCES, RULES, TECHS, TECH_BY, TREES, UNITS, WONDERS, policyCost } from "./game/data";
import { nextDecision, type Decision } from "./game/guide";
import { chooseCharter, chooseName } from "./game/incorporation";
import { folkLabel, SPHERES, TRIBES, tribeOf } from "./game/peoples";
import { craftOp, defend } from "./game/statecraft";
import { FAITH_BY, easeHierarchy, isFolkFaith, nameHeir, patronizeSecondRite, paySteppe, setSerfdom } from "./game/faiths";
import { FOLK_THRESHOLD, edgesFor, ensureFolk, pathOutline, propFolk, resolveIndicReform, resolveReformation, takeFaithStep } from "./game/faithpath";
import { churchIdFor, membersOf, pushChurch } from "./game/worldchurch";
import { hexKey, hexToPixel } from "./game/hex";
import { eraName } from "./game/eras";
import { cohortMen, formatMen, hostOf } from "./game/host";
import {
  availableTechs,
  capitalOf,
  citiesOf,
  cityReport,
  clerk,
  describeTile,
  forecast,
  gatherMods,
  goldCost,
  human,
  tileYield,
  influence,
  isMil,
  supplyOf,
  usedSupply,
  luxuryCopies,
  playerBy,
  policyReady,
  power,
  researchTurns,
  scoreOf,
  unitsOf,
  boot,
  recomputeVision,
} from "./game/model";
import { influenceInstitution } from "./game/institutions";
import { bundleMerit, lawMerit, perceptions, proclaimLaws } from "./game/legitimacy";
import { canLegislate, factionReport, orderCtx } from "./game/order";
import { unitOrders } from "./game/orders";
import { installSuccessor } from "./game/regime";
import {
  autosaveSummary,
  deleteSlot,
  formatWhen,
  hasContinue,
  listSlots,
  readAutosave,
  readSlot,
  slotOccupied,
  writeAutosave,
  writeSlot,
} from "./game/saves";
import { newGame } from "./game/setup";
import { autoplay, endHumanTurn } from "./game/turn";
import type { City, Game, Player, QueueItem, Tile, Unit } from "./game/types";
import { artCulture, unitArtUrl } from "./render/art";
import { ROSTER, ROSTER_BY } from "./game/roster";
import { chooseSide, lever, mindOf, peopleCount, proclaim, proclamationCost, setTax as setNationTax, statelessAct, toggleAuto, trend, type InstId, type Lever } from "./game/nation";
import { offerMarriage, offerVassal, peacefulUnion, unifyDistance } from "./game/unify";
import { appealOf, crushPolicy, mixLine, resistanceOf, setStance as setDiaspora, setStatus, setTenure, spawnExile, statelessExtra, subjectLine } from "./game/realm";
import { animLabel, beginSettle, burst, cycleAnim, cycleVolume, flash, ghost, loadVolume, lunge, play, ripple, settleTarget, showToast, skip, slide, volumeLabel } from "./ui/juice";
import { centerOn, drawMap, drawMinimap, forceLook, gridVisible, setGrid, tileAtScreen, type Cam } from "./render/map";
import { atlasEntries, citySprite, fortSprite, portraitFrame, treeSprite, type CityLook } from "./render/paint";

type Screen = "none" | "city" | "tech" | "order" | "creed" | "ledger" | "diplo" | "trade" | "record" | "faith" | "institutions" | "regime" | "saves" | "join" | "treasury" | "people";

interface UI {
  g: Game | null;
  cam: Cam;
  screen: Screen;
  sel: string | null;
  city: string | null;
  hover: { q: number; r: number } | null;
  tip: { x: number; y: number } | null;
  civ: string;
  seed: string;
  diplo: string | null;
  dirty: boolean;
  seen: number;
  drag: { x: number; y: number; cx: number; cy: number; moved: boolean } | null;
  confirm: { n: number; kind: "save" | "delete" } | null;
  note: string;
  skip: string[];
  ack: string;
  size: "small" | "normal" | "large";
  war: { ownerId: string; q: number; r: number } | null;
}

const ui: UI = {
  g: null,
  cam: { x: 0, y: 0, z: 1.2 },
  screen: "none",
  sel: null,
  city: null,
  hover: null,
  tip: null,
  civ: "franks",
  seed: "ledger",
  diplo: null,
  dirty: true,
  seen: 0,
  drag: null,
  confirm: null,
  note: "",
  skip: [],
  ack: "",
  size: "normal",
  war: null,
};

export function reportError(text: string) {
  let box = document.getElementById("crash");
  if (!box) {
    box = document.createElement("div");
    box.id = "crash";
    document.body.appendChild(box);
  }
  box.innerHTML = `<h2>The record stopped</h2><pre style="white-space:pre-wrap">${text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!))}</pre><p>The previous save was not deleted.</p>`;
}

export function mount(root: HTMLElement, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const resize = () => {
    canvas.width = root.clientWidth;
    canvas.height = root.clientHeight;
  };
  resize();
  addEventListener("resize", resize);
  const loop = (t: number) => {
    try {
      if (ui.g) {
        const born = settleTarget();
        if (born) {
          const p = hexToPixel(born.q, born.r);
          ui.cam.x += (p.x - ui.cam.x) * 0.08;
          ui.cam.y += (p.y - ui.cam.y) * 0.08;
        }
        const city = ui.screen === "city" ? ui.g.cities.find((c) => c.id === (ui.city ?? human(ui.g!).capitalId)) : null;
        const drawT = performance.now();
        drawMap(ctx, ui.g, ui.cam, { hover: ui.hover, reach: reach(), attack: attacks(), pulse: t / 400, selected: ui.sel, worked: city ? new Set(city.worked) : undefined });
        (window as unknown as { __spocDraw?: number }).__spocDraw = performance.now() - drawT;
      }
      if (ui.dirty) {
        paint(root);
        ui.dirty = false;
        const tip = root.querySelector("#hovertip") as HTMLElement | null;
        if (tip && ui.tip) {
          tip.style.left = `${ui.tip.x + 16}px`;
          tip.style.top = `${ui.tip.y + 16}px`;
        }
      }
      const mini = root.querySelector("#minimap") as HTMLCanvasElement | null;
      if (mini && ui.g) drawMinimap(mini.getContext("2d")!, ui.g, ui.cam, canvas.width, canvas.height);
    } catch (err) {
      console.error(err);
      ui.dirty = false;
      reportError(err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  root.addEventListener("click", (ev) => onClick(ev, canvas));
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button === 2 || e.button === 1) ui.drag = { x: e.clientX, y: e.clientY, cx: ui.cam.x, cy: ui.cam.y, moved: false };
  });
  addEventListener("pointermove", (e) => {
    if (!ui.drag) {
      const r = canvas.getBoundingClientRect();
      const t = ui.g && tileAtScreen(ui.g, ui.cam, canvas.width, canvas.height, e.clientX - r.left, e.clientY - r.top);
      const next = t ? { q: t.q, r: t.r } : null;
      ui.tip = { x: e.clientX, y: e.clientY };
      if (ui.hover?.q !== next?.q || ui.hover?.r !== next?.r) ui.dirty = true;
      ui.hover = next;
      const tip = document.getElementById("hovertip");
      if (tip && ui.g && next) {
        tip.style.left = `${e.clientX + 16}px`;
        tip.style.top = `${e.clientY + 16}px`;
      }
      return;
    }
    const dx = e.clientX - ui.drag.x;
    const dy = e.clientY - ui.drag.y;
    if (Math.hypot(dx, dy) > 4) ui.drag.moved = true;
    ui.cam.x = ui.drag.cx - dx / ui.cam.z;
    ui.cam.y = ui.drag.cy - dy / ui.cam.z;
  });
  addEventListener("pointerup", () => (ui.drag = null));
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    ui.cam.z = Math.max(0.55, Math.min(2.1, ui.cam.z * (e.deltaY > 0 ? 0.92 : 1.08)));
  }, { passive: false });
  addEventListener("keydown", (e) => {
    if (!ui.g) return;
    if (e.key === "Escape") { ui.screen = "none"; ui.dirty = true; }
    if (e.key === "Enter" && !e.repeat) end();
    if (e.key === "n") cycle();
    if (e.key === "f" && selectedUnit() && unitOrders(ui.g, selectedUnit()!).some((o) => o.act === "fortify")) doFortify(selectedUnit()!);
    if (e.key === "t") ui.screen = "tech";
    if (e.key === "o") ui.screen = "order";
    ui.dirty = true;
  });
  loadVolume();
  paint(root);
}

function reach() {
  const set = new Set<number>();
  const u = selectedUnit();
  if (!u || !ui.g) return set;
  const map = reachMap(ui.g, u);
  for (const k of map.end) set.add(k);
  return set;
}

function attacks() {
  const set = new Set<number>();
  const u = selectedUnit();
  if (!u || !ui.g || !isMil(u)) return set;
  const def = UNITS[u.kind];
  for (const o of ui.g.units) {
    if (o.ownerId === u.ownerId || !isMil(o)) continue;
    const d = Math.max(Math.abs(o.q - u.q), Math.abs(o.r - u.r), Math.abs(o.q + o.r - u.q - u.r));
    if (def.ranged > 0 && d <= def.range) set.add(hexKey(o.q, o.r));
    if (d === 1) set.add(hexKey(o.q, o.r));
  }
  return set;
}

function selectedUnit(): Unit | null {
  return ui.g?.units.find((u) => u.id === ui.sel) ?? null;
}

function paint(root: HTMLElement) {
  let hud = root.querySelector("#hud") as HTMLElement | null;
  let modal = root.querySelector("#modal") as HTMLElement | null;
  let title = root.querySelector("#title") as HTMLElement | null;
  if (!hud || !modal || !title) {
    root.insertAdjacentHTML("beforeend", `<div id="hud"></div><div id="modal"></div><div id="title"></div>`);
    hud = root.querySelector("#hud") as HTMLElement;
    modal = root.querySelector("#modal") as HTMLElement;
    title = root.querySelector("#title") as HTMLElement;
  }
  if (!ui.g) {
    hud.innerHTML = "";
    title.style.display = "";
    title.innerHTML = titleScreen();
    modal.innerHTML = ui.screen === "saves" ? `<div class="sheet">${saveSheet()}</div>` : "";
    return;
  }
  title.innerHTML = "";
  title.style.display = "none";
  const g = ui.g;
  const p = human(g);
  if (p.regime?.notice && ui.screen === "none") ui.screen = "regime";
  const led = forecast(g, p);
  const host = hostOf(g, p);
  const tech = p.research ? TECH_BY[p.research] : null;
  const turns = researchTurns(g, p);
  const decision = nextDecision(g, p, { defer: ui.skip, crisis: ui.ack });
  const faithName = FAITH_BY[p.stateFaith]?.name ?? "Faith";
  const noted = g.log.filter((line) => line.toast || line.kind === "war" || line.kind === "bad");
  const notes: typeof noted = [];
  for (const line of noted) if (notes[notes.length - 1]?.text !== line.text) notes.push(line);
  notes.splice(0, Math.max(0, notes.length - 4));
  hud.innerHTML = `
    <div class="topbar ${ui.screen === "none" ? "" : "hide"}" title="${esc(meterTip(p))}">
      <span>Gold <b>${Math.round(p.gold)}</b> <small>${led.net >= 0 ? "+" : ""}${Math.round(led.net)}</small></span>
      <span>Science <b>${Math.round(led.science)}</b>${tech && ui.screen === "none" ? ` · ${esc(tech.name)} ${turns}t` : ""}</span>
      <span title="${esc(meterTip(p))}">Mood <b>${Math.round(mindOf(p).meters.mood)}</b></span>
      <span>${esc(eraName(g.turn, p))}</span>
      <span>Turn <b>${g.turn}</b></span>
    </div>
    <div class="clerk ${ui.screen === "none" ? "" : "hide"}" title="${esc(decision?.advice ?? "")}">${esc(g.victory ? g.victory.text : decision ? `${decision.prompt} ${decision.advice}` : clerk(g, p))}</div>
    ${ui.war ? `<div class="warask"><b>Declare war?</b><p>True legitimacy −8. Consent −6. The attack resolves on the same confirm.</p><button data-act="war-yes">Declare and attack</button> <button data-act="war-no">Stand down</button></div>` : ""}
    <div class="advisors ${ui.screen === "city" ? "hide" : ""}">
      <button data-act="treasury" title="Domestic. Tax, budget, and the treasury.">Domestic</button>
      <button data-act="trade" title="Trade advisor. Routes and gold.">Trade</button>
      <button data-act="order" title="Military advisor. Host, legitimacy, unrest.">Military</button>
      <button data-act="diplo" title="Foreign advisor. Met nations, union, war.">Foreign</button>
      <button data-act="creed" title="Cultural advisor. Creeds and policies.">Cultural</button>
      <button data-act="tech" title="Science advisor. Research.">Science</button>
      <button data-act="faith" title="Faiths and the state rite.">Faiths</button>
      <button data-act="institutions" title="Institutions and their levers.">Institutions</button>
      <button data-act="watch" title="Counter-intelligence.">Watch</button>
      <button data-act="regime" title="Regime, telos, and factions.">Regime</button>
      <button data-act="people" title="The People. Count, identity, diaspora.">People</button>
      <button data-act="saves" title="Save and load.">Saves</button>
      <button data-act="record" title="The record of this game.">Record</button>
      <button data-act="volume" title="Sound. Full, soft, or muted.">${volumeLabel()}</button>
      <button data-act="anim" title="Animation speed. Normal, fast, or off.">${animLabel()}</button>
      <button data-act="grid" title="Faint hex grid. Off by default.">${gridVisible() ? "Grid on" : "Grid"}</button>
    </div>
    <div class="notices ${ui.screen === "city" ? "hide" : ""}">${notes.map((line) => `<div class="notice" title="${esc(line.text)}">${esc(line.text)}</div>`).join("")}</div>
    <div class="corner ${ui.screen === "city" ? "hide" : ""}">
      <button class="enter" data-act="end" title="${esc(decision?.advice ?? "End the turn.")}">${decision ? esc(decision.button) : "End Turn"}</button>
      <canvas id="minimap" width="220" height="140" title="Minimap. Terrain, borders, and cities."></canvas>
      <div class="unitpanel">${dockCard(g, p)}</div>
    </div>
    <div id="hovertip" class="hovertip">${ui.screen === "none" ? hoverTip(g, p) : ""}</div>`;
  modal.innerHTML = ui.screen === "none" ? "" : ui.screen === "city"
    ? `<div class="cityhud"><button class="closex" data-act="close" title="Close">×</button>${citySheet(g, p)}</div>`
    : `<div class="overlay"><button class="closex" data-act="close" title="Close">×</button><div class="sheet">${sheet(g, p)}</div></div>`;
}

function hoverTip(g: Game, p: Player) {
  if (!ui.hover) return "";
  const tile = g.tiles.find((t) => t.q === ui.hover!.q && t.r === ui.hover!.r);
  if (!tile || (p.vis[tile.i] ?? 0) < 1) return "";
  const y = tileYield(g, p, tile, gatherMods(g, p));
  const city = g.cities.find((c) => c.q === tile.q && c.r === tile.r);
  const units = g.units.filter((u) => u.q === tile.q && u.r === tile.r && (u.ownerId === p.id || (p.vis[tile.i] ?? 0) >= 2));
  const mind = mindOf(p);
  const arrow = (now: number, prev: number) => (now > prev + 0.4 ? "↑" : now < prev - 0.4 ? "↓" : "→");
  return `<b>${describeTile(g, p, tile).map(esc).join(" · ")}</b>
    <div>Food ${y.food} · Hammers ${y.prod} · Gold ${y.gold} · Science ${y.sci}</div>
    ${city ? `<div>${esc(city.name)} · size ${city.pop} · ${city.queue[0] ? esc(nameOf(city.queue[0])) : "idle"}</div>` : ""}
    ${units.map((u) => `<div>${esc(UNITS[u.kind]?.name ?? u.kind)} · ${UNITS[u.kind]?.str ?? 0}.${UNITS[u.kind]?.ranged ?? 0}.${u.moves} · ${u.hp} hp</div>`).join("")}
    <div>Mood ${Math.round(mind.meters.mood)}${arrow(mind.meters.mood, mind.prev.mood)} · People ${peopleCount(g, p)}</div>`;
}

function needsCount(g: Game, p: Player) {
  return unitsOf(g, p.id).filter((u) => needsOrders(g, u)).length;
}

function dockCard(g: Game, p: Player) {
  const u = selectedUnit();
  const city = g.cities.find((c) => c.id === ui.city);
  const tile = ui.hover ? g.tiles.find((t) => t.q === ui.hover!.q && t.r === ui.hover!.r) : null;
  if (u && u.ownerId === p.id) {
    const def = UNITS[u.kind];
    const orders = unitOrders(g, u);
    const strike = ui.hover ? previewStrike(g, u, ui.hover.q, ui.hover.r) : null;
    const color = tribeOf(p)?.color ?? "#b08a3e";
    return `<div class="unitcard">
      <div class="portrait" style="border-color:${esc(color)}"><img src="${unitArtUrl(artCulture(p), u.kind)}" alt=""></div>
      <div class="ustats">
        <h3>${esc(def.name)}</h3>
        <div class="hp" title="Health ${u.hp}"><i style="width:${Math.max(0, Math.min(100, u.hp))}%"></i></div>
        <div class="mini ustatline"><span>${u.hp} health</span><span>${u.moves} moves</span>${u.fortify ? "<span>fortified</span>" : ""}${cohortMen(u.kind) ? `<span>${formatMen(cohortMen(u.kind))}</span>` : ""}</div>
        ${strike ? `<div class="mini">${esc(strike)}</div>` : ""}
      </div>
      <div class="uacts">${orders.map((o) => `<button class="ubtn" data-act="${o.act}" ${o.id ? `data-id="${esc(o.id)}"` : ""} title="${esc(o.hint)}">${svg(o.act)}</button>`).join("")}</div>
    </div>`;
  }
  if (city && city.ownerId === p.id) {
    const rep = cityReport(g, p, city);
    const focuses = (["balance", "food", "prod", "gold"] as const).filter((id) => city.focus !== id);
    return `<div class="card"><h3>${esc(city.name)}${city.capital ? " · capital" : ""}${city.riot ? " · riot" : ""}</h3>
      <div class="mini">Pop ${city.pop} · food ${rep.yields.food - rep.eat >= 0 ? "+" : ""}${rep.yields.food - rep.eat} · hammers ${rep.prod}</div>
      <div class="mini">${city.queue[0] ? `Building ${nameOf(city.queue[0])}${rep.prodTurns ? ` · ${rep.prodTurns}t` : ""}` : "Queue empty"}</div>
      <div class="row"><button data-act="city">City screen</button>${focuses.map((id) => `<button data-act="focus" data-id="${id}" title="Work the city for ${id}">${id === "prod" ? "Hammers" : id[0].toUpperCase() + id.slice(1)}</button>`).join("")}</div></div>`;
  }
  if (tile) return `<div class="card"><h3>Tile</h3><div class="mini">${describeTile(g, p, tile).map(esc).join(" · ")}</div></div>`;
  return `<div class="card"><h3>${esc(tribeOf(p)?.name ?? CIV_BY[p.civId]?.name ?? "")}</h3><div class="mini">Select a unit. Right-drag to pan. The wheel zooms.</div></div>`;
}

function canTakePolicy(p: Player, pol: { id: string; opener?: boolean; tree: string; finisher?: boolean }) {
  if (p.policies.includes(pol.id) || pol.finisher) return false;
  if (p.regime?.locked?.includes(pol.tree)) return false;
  if (!pol.opener && !p.policies.includes(pol.tree)) return false;
  const n = p.policies.filter((id) => !POLICY_BY[id]?.finisher).length;
  if (p.culture < (p.freePolicy ? 0 : policyCost(n))) return false;
  if (pol.opener && !canLegislate(p)) return false;
  return true;
}

function unmetActs(p: Player, o: Player) {
  const d = unifyDistance(p, o);
  const unionWhy = d >= 40 ? `Cultural distance is ${d}. Union needs under 40, and you have not met.` : "You have not met this people yet.";
  return `<button disabled title="${unionWhy}">Peaceful union</button><button disabled title="Vassalage needs contact first.">Ask vassalage</button>`;
}

function diploActs(g: Game, p: Player, o: Player) {
  const war = p.warWith.includes(o.id);
  const pact = !!p.craft?.pacts?.includes(o.id) || !!o.craft?.pacts?.includes(p.id);
  const bits: string[] = [];
  if (!war) bits.push(`<button data-act="war" data-id="${o.id}">Declare war</button>`);
  if (!war) bits.push(`<button data-act="union" data-id="${o.id}" title="Peaceful union. Distance must be under 40. Trust and legitimacy at least 50. Costs 40 gold.">Peaceful union</button>`);
  if (!war) bits.push(`<button data-act="vassal" data-id="${o.id}">Ask vassalage</button>`);
  if (!war) bits.push(`<button data-act="marriage" data-id="${o.id}">Marriage</button>`);
  if (war) bits.push(`<button data-act="peace" data-id="${o.id}">Offer peace</button>`);
  if (p.gold >= 20) bits.push(`<button data-act="deal" data-id="${o.id}">Offer favor</button>`);
  if (!war && !pact && p.gold >= 20) bits.push(`<button data-act="defend" data-id="pact" data-kind="${o.id}">Pact</button>`);
  const crafts: [string, string, number][] = [
    ["fund-church", "Fund rites", 40],
    ["fund-university", "Fund schools", 40],
    ["fund-press", "Pamphlets", 28],
    ["bribe-nobles", "Bribe nobles", 45],
    ["plant-agents", "Agents", 32],
    ["back-separatists", "Pretender", 50],
    ["export-ideology", "Ideology", 38],
  ];
  for (const [op, label, cost] of crafts) {
    if (p.gold < cost || pact) continue;
    if (war && op !== "back-separatists" && op !== "plant-agents") continue;
    if (op === "fund-university" && !o.order.institutions.find((i) => i.id === "university")?.founded) continue;
    if (op === "back-separatists" && o.order.unrest < 20 && o.order.consent > 55 && !o.order.feudal) continue;
    bits.push(`<button data-act="craft" data-id="${o.id}" data-kind="${op}" title="${cost} gold">${label}</button>`);
  }
  return bits.join("");
}

function emblem(id: string, color: string) {
  let h = 0;
  for (const c of id) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const mark = [
    `<path d="M24 10l5 12h-10z" fill="#f4ead7"/>`,
    `<circle cx="24" cy="22" r="8" fill="none" stroke="#f4ead7" stroke-width="2.4"/>`,
    `<path d="M15 30V16h18v14M20 16v-4h8v4" fill="none" stroke="#f4ead7" stroke-width="2.2"/>`,
    `<path d="M14 28l10-16 10 16z" fill="none" stroke="#f4ead7" stroke-width="2.2"/>`,
  ][h % 4];
  return `<svg class="emblem" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="${color}"/>${mark}</svg>`;
}

function svg(name: string) {
  const paths: Record<string, string> = {
    gold: `<circle cx="12" cy="12" r="7" fill="#e6c56a" stroke="#6b4e16" stroke-width="1.4"/>`,
    science: `<path d="M9 4h6v3a4 4 0 0 1-2 3.4V14h2v2H9v-2h2v-3.6A4 4 0 0 1 9 7V4z" fill="#9fd0ff"/>`,
    faith: `<path d="M12 3l2 6h6l-5 4 2 6-5-3.5L7 19l2-6-5-4h6z" fill="#f0e2b0"/>`,
    culture: `<path d="M6 16c2-6 4-8 6-8s4 2 6 8" fill="none" stroke="#e7c2d4" stroke-width="1.6"/><circle cx="12" cy="8" r="2" fill="#e7c2d4"/>`,
    order: `<path d="M5 7h14v3H5zM8 10v7h3v-7M13 10v7h3v-7" fill="none" stroke="#d7c4a2" stroke-width="1.5"/>`,
    law: `<path d="M12 4v14M6 8h12M8 8l-2 6h4L8 8zm8 0l-2 6h4l-2-6z" fill="none" stroke="#f0e2b0" stroke-width="1.4"/>`,
    found: `<path d="M4 18V9l8-5 8 5v9H4z" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
    job: `<path d="M4 16l6-6 2 2-6 6H4v-2zm8-8l2-2 3 3-2 2" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
    fortify: `<path d="M12 3l7 3v6c0 4-3 6-7 8-4-2-7-4-7-8V6z" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
    sleep: `<path d="M16 6a6 6 0 1 1-8 8 5 5 0 0 0 8-8z" fill="currentColor"/>`,
    skip: `<path d="M7 6v12l8-6z" fill="currentColor"/>`,
    wake: `<circle cx="12" cy="12" r="3.2" fill="currentColor"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6 6l1.5 1.5M16.5 16.5L18 18M18 6l-1.5 1.5M7.5 16.5L6 18" stroke="currentColor"/>`,
    raid: `<circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 8l8 8" stroke="currentColor"/>`,
    pillage: `<path d="M12 4c2 3 4 4 4 7a4 4 0 1 1-8 0c0-3 2-4 4-7z" fill="currentColor"/>`,
    embark: `<path d="M3 14c2 2 4 2 6 0s4-2 6 0 4 2 6 0" fill="none" stroke="currentColor" stroke-width="1.6"/>`,
    disband: `<path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="1.7"/>`,
  };
  const body = paths[name] ?? paths.job;
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

function sheet(g: Game, p: Player) {
  if (ui.screen === "order") return orderSheet(g, p);
  if (ui.screen === "creed") return creedSheet(g, p);
  if (ui.screen === "tech") return techSheet(g, p);
  if (ui.screen === "ledger") return ledgerSheet(g, p);
  if (ui.screen === "city") return citySheet(g, p);
  if (ui.screen === "diplo") return diploSheet(g, p);
  if (ui.screen === "trade") return tradeSheet(g, p);
  if (ui.screen === "record") return recordSheet(g, p);
  if (ui.screen === "faith") return faithSheet(g, p);
  if (ui.screen === "institutions") return institutionSheet(g, p);
  if (ui.screen === "join") return joinSheet(g, p);
  if (ui.screen === "regime") return regimeSheet(g, p);
  if (ui.screen === "treasury") return treasurySheet(g, p);
  if (ui.screen === "people") return peopleSheet(g, p);
  if (ui.screen === "saves") return saveSheet();
  return "";
}

function faithSheet(g: Game, p: Player) {
  const faith = FAITH_BY[p.stateFaith];
  const church = p.order.institutions.find((i) => i.id === "church");
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Faiths of the realm</h2>
    <p title="${esc(faith?.structure ?? "")} ${esc(faith?.doctrine ?? "")}">State tradition: <b>${esc(faith?.name ?? p.stateFaith)}</b>. ${esc(faith?.kingship ?? "")}</p>
    <div class="grid3">
      ${p.communities.map((c) => {
        const def = FAITH_BY[c.id];
        return `<div class="panel" title="${esc(def?.doctrine ?? "")}"><h3>${esc(def?.name ?? c.id)}</h3><div class="bar"><i style="width:${c.share}%"></i></div><p>${c.share}% · ${c.id === p.stateFaith ? "in force" : "households"}</p></div>`;
      }).join("")}
    </div>
    <h3>The institution that carries it</h3>
    <p class="mini">${church ? `Power ${Math.round(church.power)} · independence ${Math.round(church.independence)} · health ${Math.round(church.health)} · corruption ${Math.round(church.corruption)} · attitude toward the ruler ${Math.round(church.attitude)}` : "No institution."} Sectarian tension ${Math.round(p.nation.sectarian)}. ${mech(p, "sanitation") ? `Sickness in the wards ${Math.round(p.nation.sickness)}.` : ""} ${mech(p, "hierarchy") ? `Varna rigidity ${Math.round(p.nation.hierarchy)}.` : ""}</p>
    <div class="row">
      ${mech(p, "pluralism") && p.gold >= 35 ? `<button data-act="rite">Patronize a second rite</button>` : ""}
      ${mech(p, "hierarchy") ? `<button data-act="hierarchy" data-id="ease">Ease rank</button><button data-act="hierarchy" data-id="tighten">Enforce rank</button>` : ""}
      ${mech(p, "primogeniture") && p.gold >= 40 ? `<button data-act="heir">Name an heir</button>` : ""}
      ${mech(p, "steppe") && p.gold >= 35 ? `<button data-act="tribute">Steppe tribute</button>` : ""}
      ${mech(p, "serfdom") ? `<button data-act="serf" data-id="${p.nation.serfdom ? "off" : "on"}">${p.nation.serfdom ? "Lift serfdom" : "Restore serfdom"}</button>` : ""}
    </div>
    ${folkMeter(p)}
    <h3>The path</h3>
    <p class="mini" title="Households stay on the old rite. A rotten shared institution opens a reform. A neighbor's conversion does not.">Each stage is a choice. Households keep the old rite.</p>
    <ol class="path">
      ${pathOutline(p.faithRoot || p.stateFaith).map((row, i) => `<li><b>${i + 1}. ${esc(row.title)}</b><br><span class="mini">${esc(row.note)}</span></li>`).join("")}
    </ol>
    ${p.faithCrisis === "reformation" ? `<h3>The Reformation</h3><p>The Catholic institution's rot has come due. Wealth, simony, spoiled clergy, and thin true legitimacy. Choose.</p><div class="row"><button data-act="reform" data-id="reform">Back the reform</button><button data-act="reform" data-id="rome">Back Rome</button><button data-act="reform" data-id="compromise">Compromise</button></div>` : ""}
    ${p.faithCrisis === "indic-reform" ? `<h3>A reform of the Brahmin order</h3><div class="row"><button data-act="indic-reform" data-id="buddhist">Buddhism</button><button data-act="indic-reform" data-id="jain">Jainism</button></div>` : ""}
    <h3>Open now</h3>
    ${edgesFor(g, p).filter((row) => row.open).map((row) => `<div class="panel" title="${esc(row.why)}"><h3>${esc(row.edge.title)}</h3><p>Faith ${row.edge.faithCost}${row.edge.goldCost ? ` · gold ${row.edge.goldCost}` : ""}</p><button data-act="faith-step" data-id="${row.edge.id}">Take this stage</button></div>`).join("") || `<p class="mini">Nothing further is open from ${esc(faith?.name ?? p.stateFaith)}.</p>`}
    ${churchBlock(g, p)}`;
}

function folkMeter(p: Player) {
  if (!isFolkFaith(p.stateFaith)) return "";
  const folk = ensureFolk(p);
  const canProp = p.faith >= 12 || p.gold >= 30;
  return `<h3>${esc(folk.name)}</h3>
    <p class="mini">${esc(folk.office)} · health ${Math.round(folk.health)} · belief ${Math.round(folk.belief)}${folk.pressure ? ` · pressing: ${esc(folk.pressure)}` : ""}${folk.omens ? ` · failed omens ${folk.omens}` : ""}${folk.propped ? ` · propped ${folk.propped}t` : ""}</p>
    <div class="bar folkbar" title="Decay ${Math.round(folk.corruption)}. The next faith opens at ${FOLK_THRESHOLD}."><i style="width:${Math.max(0, Math.min(100, folk.corruption))}%"></i><em class="mark" style="left:${FOLK_THRESHOLD}%"></em></div>
    <p class="mini">Decay ${Math.round(folk.corruption)} / ${FOLK_THRESHOLD}. The mark is the threshold. Urban life, foreign faiths, wealth, war, failed omens, spoiled elders, and thin legitimacy push it. A missionary speeds the rot and names what would replace it. Paying faith does not open the door by itself.</p>
    ${canProp ? `<button data-act="prop-folk" title="12 faith or 30 gold. Decay falls. Growth and science are thinner for 6 turns.">Prop up the rite</button>` : `<p class="mini">Propping the rite up costs 12 faith or 30 gold.</p>`}`;
}

function churchPushes(p: Player) {
  const buttons = [
    p.gold >= 30 ? `<button data-act="church-push" data-id="donate" title="30 gold. Shared rot falls a little. Wealth rises for every member.">Donate</button>` : "",
    p.gold >= 25 ? `<button data-act="church-push" data-id="lobby" title="25 gold. Legitimacy rises, and so does the smell of politics.">Lobby</button>` : "",
    p.gold >= 40 ? `<button data-act="church-push" data-id="council" title="40 gold. Helps if the body's legitimacy is still high.">Council</button>` : "",
    p.gold >= 20 ? `<button data-act="church-push" data-id="bishops" title="20 gold. Your bishops warm to you. The shared church rots.">Bishops</button>` : "",
    `<button data-act="church-push" data-id="tax" title="Take local gold. Clergy sour, and shared rot rises.">Tax clergy</button>`,
  ];
  return buttons.filter(Boolean).join("");
}

function churchBlock(g: Game, p: Player) {
  const id = churchIdFor(p.stateFaith);
  if (!id) return `<p class="mini">No international church holds you yet. Early Christianity and a folk rite are not the papacy.</p>`;
  const body = (g.churches ?? []).find((c) => c.id === id);
  if (!body) return "";
  const members = membersOf(g, id);
  return `<h3>${esc(body.name)}</h3><p>Shared rot ${Math.round(body.rot)} · wealth ${Math.round(body.wealth)} · legitimacy ${Math.round(body.legitimacy)}. Members: ${members.map((m) => esc(m.stateName)).join(", ") || "you"}.</p><p class="mini">What you donate, lobby, or tax is felt by every member. You influence this body. You do not own it.</p>
    <p>
      ${churchPushes(p)}
    </p>`;
}

function mech(p: Player, id: string) {
  const tribe = tribeOf(p);
  if (tribe) return tribe.mechanics.includes(id);
  return !!CIV_BY[p.civId]?.traits.some((t) => t.id === id);
}

function orderSheet(g: Game, p: Player) {
  const cap = capitalOf(g, p);
  const fed = cap ? cityReport(g, p, cap).surplus >= 0 : false;
  const ctx = orderCtx(g, p, citiesOf(g, p.id), fed);
  const host = hostOf(g, p);
  ctx.strain = host.cap ? host.fielded / host.cap : 0;
  const faces = factionReport(p, ctx);
  const o = p.order;
  const bar = (n: number) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, n))}%"></i></div>`;
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Order</h2>
    <p>True legitimacy is whether the laws pass the tests: reasonable, for the common good, within the writ, and public. Consent is what each group believes. A just law can be hated. A popular one can still be rotting the realm. Unrest follows consent, not the tests.</p>
    <div class="grid4">
      ${stat("True legitimacy", Math.round(o.legitimacy), bar(o.legitimacy))}
      ${stat("Consent", Math.round(o.consent), bar(o.consent))}
      ${stat("Law's merit", bundleMerit(p), bar(bundleMerit(p)))}
      ${stat("Cohesion", Math.round(o.cohesion), bar(o.cohesion))}
      ${stat("Fertility", Math.round(o.fertility), bar(o.fertility))}
      ${stat("Family", Math.round(o.family), bar(o.family))}
      ${stat("Trust", Math.round(o.trust), bar(o.trust))}
      ${stat("Crime", Math.round(o.crime), bar(o.crime))}
      ${stat("Elite decadence", Math.round(o.decadence), bar(o.decadence))}
      ${stat("Unrest", o.unrest, bar(o.unrest))}
    </div>
    <h3>Vice</h3>
    <p class="mini">Gaming houses, bawdy shows, blood sports, and drink. Suppress them and you spend legitimacy, especially under Liberty. Indulge them and the treasury sings while families thin.</p>
    <div class="row">
      ${g.turn >= o.viceLock ? (["suppress", "tolerate", "indulge"] as const).filter((v) => v !== o.vice).map((v) => `<button data-act="vice" data-id="${v}">${v}</button>`).join("") : `<span class="mini">The censors are still out.</span>`}
    </div>
    <h3>The host · ${esc(host.label)} · ${formatMen(host.fielded)} / ${formatMen(host.cap)}</h3>
    <p class="mini">${esc(host.detail)} Iron sources ${host.iron}. Horse sources ${host.horses}. Strain ${Math.round(ctx.strain * 100)}%.</p>
    <div class="row">
      ${g.turn >= o.musterLock && o.muster !== "mass" ? `<button data-act="muster" data-id="mass">Arm the commons</button>` : ""}
      ${g.turn >= o.musterLock && o.muster !== "elite" ? `<button data-act="muster" data-id="elite">Household warriors</button>` : ""}
      ${o.feudal && p.gold >= 90 && o.legitimacy >= 40 ? `<button data-act="writ">Restore the writ (90g)</button>` : ""}
    </div>
    <h3>The laws, and who believes them</h3>
    <p class="mini">Merit does not move when you pay a crier. Consent does, for a few turns.</p>
    ${p.gold >= 25 ? `<button data-act="proclaim">Proclaim the laws (25g)</button>` : ""}
    <div class="grid4" style="margin-top:12px">
      ${(["tax", "vice", "coin", "muster"] as const).map((slot) => {
        const law = lawMerit(p, slot);
        return `<div class="panel"><h3>${esc(law.label)} · ${law.score}</h3><p class="mini">${esc(law.summary)}</p>${law.tests.map((t) => `<p class="mini"><b>${esc(t.name)} ${t.score}</b> ${esc(t.line)}</p>`).join("")}</div>`;
      }).join("")}
    </div>
    <div class="grid4">
      ${perceptions(p).map((row) => `<div class="panel"><h3>${esc(row.name)}</h3><b>${row.score}</b><p class="mini">${row.kind === "institution" ? "Institution" : "Faction"} · ${esc(row.line)}</p></div>`).join("")}
    </div>
    ${o.crisis ? `<p><b>${esc(o.crisis.kind)}</b> · ${o.crisis.turns} turns · ${esc(o.crisis.text)}</p><button data-act="ack-crisis">I have heard them</button>` : ""}
    <button data-act="defer" data-id="faction">Refuse the demand this turn</button>
    <div class="grid4" style="margin-top:12px">
      ${faces.map((f) => {
        const cost = 28 + Math.round(f.power * 0.55);
        return `<div class="panel"><h3>${esc(f.name)}</h3><div class="${f.mood < -15 ? "mood-bad" : "mood-good"}">Mood ${Math.round(f.mood)}</div><p class="mini" title="${esc(f.why)}">${esc(f.why)}</p>${p.gold >= cost ? `<button data-act="favor" data-id="${f.id}" title="${cost} gold">Buy favor</button>` : ""}</div>`;
      }).join("")}
    </div>`;
}

function joinSheet(g: Game, p: Player) {
  const item = (g.pending ?? []).find((j) => g.cities.some((c) => c.id === j.cityId && c.ownerId === p.id));
  if (!item) return `<button class="ghost" data-act="close">Close</button><p>No city is waiting on terms.</p>`;
  const city = g.cities.find((c) => c.id === item.cityId);
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Incorporation · ${esc(city?.name ?? "City")}</h2>
    <p>${esc(item.fromName)} lived here. Cultural distance <b>${item.distance}</b>. Close peoples accept equality. Distant ones keep a separate identity unless you pay in resentment.</p>
    <p class="mini">Chosen terms: ${item.charter ?? "not yet"}. Chosen name: ${item.name ?? "not yet"}.</p>
    <h3>Terms</h3>
    <div class="row">
      <button data-act="charter" data-id="${item.id}" data-kind="equal">Full political rights</button>
      <button data-act="charter" data-id="${item.id}" data-kind="autonomy">Autonomy</button>
      <button data-act="charter" data-id="${item.id}" data-kind="subject">Crush and extract</button>
    </div>
    <p class="mini">Rights raise loyalty and anger your own grandees. Autonomy is stable and leaves a separatist seed, worse when distance is high. A crush pays gold and labor now, hits legitimacy, and is remembered.</p>
    <h3>The state's name</h3>
    <p>History so far: ${(p.nameHistory ?? []).map((h) => `${esc(h.name)} (turn ${h.turn})`).join(" · ") || esc(p.stateName)}</p>
    <div class="row">
      <button data-act="rename" data-id="${item.id}" data-kind="keep">Keep ${esc(p.stateName)}</button>
      <button data-act="rename" data-id="${item.id}" data-kind="merged">A merged name</button>
      <button data-act="rename" data-id="${item.id}" data-kind="grand">Proclaim a realm</button>
    </div>
    <p class="mini">Keeping the name pleases the core and leaves newcomers cold. A merged name eases union and nicks custom. A grand title boosts legitimacy only if the realm is already strong.</p>`;
}

function institutionSheet(g: Game, p: Player) {
  const card = (id: "church" | "university") => {
    const body = p.order.institutions.find((i) => i.id === id)!;
    const title = id === "church" ? (churchIdFor(p.stateFaith) ? "Your bishops" : "Local rites") : "Universities";
    return `<div class="panel"><h3>${title}</h3>
      <p class="mini">${body.founded ? `Standing · agenda ${body.agenda}` : "Not yet founded."}</p>
      <p>Power ${Math.round(body.power)} · independence ${Math.round(body.independence)} · health ${Math.round(body.health)} · corruption ${Math.round(body.corruption)} · attitude ${Math.round(body.attitude)}</p>
      <p class="mini">${body.attitude > 20 ? "Goodwill lets them repeat your laws." : body.attitude < -20 ? "Hostility can block a law or starve the schools." : "They have not chosen the court."}</p>
      <div class="row">${instActs(p, id, body)}</div>
    </div>`;
  };
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Institutions</h2>
    <p class="mini">Church, Universities, Army, Nobility, Merchants, and Press. Loyalty and independence, with Fund, Control, Honor, and Leave free on the Treasury.</p>
    <p>These are not buildings you own. They have an agenda, a competence, and a view of you. Funding makes them healthier and less obedient. Appointment buys a speech and breeds corruption. Pressure works once and costs the seal. A privilege buys their blessing and their independence.</p>
    <div class="grid3">${card("church")}${card("university")}</div>
    <h3>International churches</h3>
    <p class="mini">One body for every member realm. Your bishops are only the local branch.</p>
    ${["latin", "orthodox", "ulama", "sangha", "brahmin"].map((id) => {
      const body = (g.churches ?? []).find((c) => c.id === id);
      if (!body) return "";
      const members = membersOf(g, id as "latin");
      if (!members.length && churchIdFor(p.stateFaith) !== id) return "";
      const mine = churchIdFor(p.stateFaith) === id;
      return `<div class="panel"><h3>${esc(body.name)}</h3>
        <p>Shared rot ${Math.round(body.rot)} · wealth ${Math.round(body.wealth)} · legitimacy ${Math.round(body.legitimacy)}${body.wave ? " · the break is open" : ""}</p>
        <p class="mini">Members: ${members.length ? members.map((m) => esc(m.stateName)).join(", ") : "none yet"}</p>
        ${mine ? `<div class="row">${churchPushes(p)}</div>` : ""}
      </div>`;
    }).join("") || `<p class="mini">No realm has entered one yet. A folk rite is not the papacy.</p>`}
    <h3>Foreign hands</h3>
    <p class="mini">This is state against state. A captured church or university shifts its agenda toward the foreign court. The press is a lever, not yet its own body.</p>
    ${(p.craft?.holds ?? []).length ? (p.craft.holds).map((h) => {
      const who = g.players.find((o) => o.id === h.fromId);
      return `<p>${esc(h.target)} · ${esc(who ? civName(who) : "a state")} · strength ${Math.round(h.strength)}</p>`;
    }).join("") : "<p class=\"mini\">No foreign hold you know of.</p>"}
    <div class="row">
      ${p.gold >= 30 ? `<button data-act="defend" data-id="counter">Counter-intelligence</button>` : ""}
      ${p.gold >= 35 ? `<button data-act="defend" data-id="patronage">Patronage</button>` : ""}
      ${p.gold >= 15 ? `<button data-act="defend" data-id="purge">Purge</button>` : ""}
      ${p.gold >= 22 || p.culture >= 15 ? `<button data-act="defend" data-id="loyalty">National loyalty</button>` : ""}
      <button data-act="defer" data-id="institution">Not this turn</button>
    </div>
    <p class="mini">Guilds, banks, and courts are later bodies. Patronage and purge are how you answer a foreign patron now.</p>`;
}

function meterHud(g: Game, p: Player) {
  const m = mindOf(p).meters;
  const prev = mindOf(p).prev;
  const bit = (label: string, key: keyof typeof m) => `<span title="${label} ${Math.round(m[key])}. Was ${Math.round(prev[key])}.">${label} <b>${Math.round(m[key])}</b>${trend(m[key], prev[key])}</span>`;
  return `${bit("Mood", "mood")}${bit("Loyalty", "loyalty")}${bit("Trust", "trust")}${bit("Virtue", "virtue")}${bit("Vitality", "vitality")}<span title="People of your starting nation across the world, and average identity.">People <b>${peopleCount(g, p)}</b> · identity <b>${Math.round(mindOf(p).identity)}</b></span><span>Crisis ${mindOf(p).crisis}</span>`;
}

function meterTip(p: Player) {
  const m = mindOf(p).meters;
  return `Mood ${m.mood.toFixed(1)}, loyalty ${m.loyalty.toFixed(1)}, trust ${m.trust.toFixed(1)}, virtue ${m.virtue.toFixed(1)}, vitality ${m.vitality.toFixed(1)}. Tax ${mindOf(p).tax}%. Gold is what you spend. The People are never spent.`;
}

function treasurySheet(g: Game, p: Player) {
  const mind = mindOf(p);
  return `<button class="ghost" data-act="close">Close</button><h2>Treasury</h2>
    <p>Gold ${Math.round(p.gold)}. Tax ${mind.tax}%. Each 10% above 30 costs mood. Gold is the only currency.</p>
    <p class="mini">${esc(meterTip(p))} Loyalty ${Math.round(mind.meters.loyalty)}, trust ${Math.round(mind.meters.trust)}, virtue ${Math.round(mind.meters.virtue)}, vitality ${Math.round(mind.meters.vitality)}. People ${peopleCount(g, p)}. Crisis ${mind.crisis}.</p>
    <div class="row">${[0, 10, 20, 30, 40, 50, 60].map((n) => `<button data-act="taxrate" data-id="${n}">${n}%</button>`).join("")}</div>
    <p class="mini">Budget shares: army ${mind.budget.army}, church ${mind.budget.church}, universities ${mind.budget.universities}, intelligence ${mind.budget.intelligence}, works ${mind.budget.works}, court ${mind.budget.court}.</p>
    ${mind.bodies.map((b) => `<div class="panel"><h3>${b.id}</h3><p>Loyalty ${Math.round(b.loyalty)} · independence ${Math.round(b.independence)} · health ${Math.round(b.health)} · corruption ${Math.round(b.corruption)} · ${b.control}${b.auto ? " · auto" : ""}</p>
      <p class="mini" title="Fund: 20 gold, loyalty +3, independence -1, corruption +2. Control lowers loyalty. Honor costs legitimacy. Leave free lets it recover and follow its own agenda.">The trap: control breeds disloyalty, gold buys loyalty, gold breeds corruption, corruption costs trust.</p>
      <div class="row"><button data-act="lever" data-kind="${b.id}" data-id="fund">Fund</button><button data-act="lever" data-kind="${b.id}" data-id="control">Control</button><button data-act="lever" data-kind="${b.id}" data-id="honor">Honor</button><button data-act="lever" data-kind="${b.id}" data-id="free">Leave free</button><button data-act="auto" data-id="${b.id}">${b.auto ? "Auto on" : "Auto-manage"}</button></div></div>`).join("")}`;
}

function peopleSheet(g: Game, p: Player) {
  const mind = mindOf(p);
  return `<button class="ghost" data-act="close">Close</button><h2>The People</h2><p>${esc(meterTip(p))}</p><p>Count ${peopleCount(g, p)}. Identity ${Math.round(mind.identity)}. ${mind.stateless ? "Stateless. The people continue." : "A state still holds."}</p>
    ${mind.stateless ? `<div class="row"><button data-act="stateless" data-id="preserve">Preserve</button><button data-act="stateless" data-id="petition">Petition</button><button data-act="stateless" data-id="migrate">Migrate</button><button data-act="stateless" data-id="rise">Rise</button><button data-act="stateless" data-id="return">Return</button></div>` : ""}
    ${mind.collapseNote ? `<p>${esc(mind.collapseNote)}</p>` : ""}
    <h3>Subject peoples</h3><p>${esc(subjectLine(p))}</p>
    <div class="row"><button data-act="status-up" data-id="${esc(Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0] || "")}">Raise status</button>
    <button data-act="status-down" data-id="${esc(Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0] || "")}">Lower status</button>
    <button data-act="stance" data-id="loyal">Loyal</button><button data-act="stance" data-id="quiet">Quiet</button><button data-act="stance" data-id="disloyal">Disloyal</button></div>
    <h3>Persuasion</h3>
    ${Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {}).map((id) => `<p>${esc(id)}: appeal ${appealOf(g, p, id)} vs resistance ${resistanceOf(p, id)}.</p>`).join("") || "<p class=\"mini\">No minority to persuade yet.</p>"}
    <h3>Policy cards</h3>
    <p class="mini">These cards show the cost before you confirm. They give no reward. The same rules bind every people and the AI.</p>
    <button data-act="policy-card" data-id="enslave">Read the enslavement card</button>
    <button data-act="policy-confirm" data-id="enslave">Confirm enslavement</button>
    <button data-act="policy-card" data-id="erase">Read the removal card</button>
    <button data-act="policy-confirm" data-id="erase">Confirm the campaign</button>
    ${mind.stateless ? `<div class="row"><button data-act="stateless" data-id="influence">Influence</button><button data-act="stateless" data-id="agitate">Agitate</button><button data-act="stateless" data-id="sabotage">Sabotage</button><button data-act="exile">Exile court</button></div>
    <div class="row"><button data-act="stance" data-id="loyal">Loyal</button><button data-act="stance" data-id="quiet">Quiet</button><button data-act="stance" data-id="disloyal">Disloyal</button></div>` : ""}`;
}

function regimeSheet(g: Game, p: Player) {
  const r = p.regime;
  if (!r) return `<button class="ghost" data-act="close">Close</button><p>The founding regime still holds the seal.</p>`;
  return `<button class="ghost" data-act="close">Close</button>
    <h2>${esc(r.name)}</h2>
    <p>Generation ${r.generation}, since turn ${r.since}. You are the nation's continuity, not the person who held the seal.</p>
    <p><b>${esc(r.basis)}</b></p>
    <p>${esc(r.notice || "The same regime still holds.")}</p>
    <p class="mini">Locked creeds: ${r.locked.length ? r.locked.join(", ") : "none"}. Counter-revolution ${r.resistance} turns, led by ${esc(r.faces[r.resist]?.name ?? r.resist)}.</p>
    <h3>Telos compass</h3>
    <p class="mini">The purpose emerges from what the nation does. A proclamation costs ${proclamationCost(p, g.turn)} legitimacy.</p>
    ${Object.entries(mindOf(p).telosPoints).map(([id, n]) => `<p>${esc(id)} <b>${n.toFixed(1)}</b> ${p.telos === id ? "· leading" : ""} <button data-act="proclaim" data-id="${id}">Proclaim</button></p>`).join("")}
    <p>Structure ${esc(p.structure || "chiefdom")}. Telos ${esc(p.telos || "survival")}.</p>
    ${(p as Player & { revolt?: boolean }).revolt ? `<div class="row"><button data-act="side" data-id="old">Back the old regime</button><button data-act="side" data-id="rebels">Back the revolutionaries</button></div>` : ""}
    <div class="grid4">
      ${(["nobles", "clergy", "merchants", "commons"] as const).map((id) => `<div class="panel"><h3>${esc(r.faces[id].name)}</h3><p class="mini">${esc(r.faces[id].blurb)}</p></div>`).join("")}
    </div>`;
}

function stat(label: string, n: number, bar: string) {
  return `<div class="panel"><h3>${label}</h3><b>${n}</b>${bar}</div>`;
}

function creedSheet(g: Game, p: Player) {
  const n = p.policies.filter((id) => !POLICIES.find((x) => x.id === id)?.finisher).length;
  const cost = p.freePolicy ? 0 : policyCost(n);
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Creeds</h2>
    <p>Culture ${p.culture} / ${cost}${p.freePolicy ? " · a policy is free" : ""}. No path is the correct one. Each can carry a realm, and each can rot it.</p>
    <button data-act="defer" data-id="policy">Not this turn</button>
    <div class="grid3">
      ${TREES.map((tree) => {
        const items = POLICIES.filter((pol) => pol.tree === tree.id);
        return `<div class="panel"><h3>${esc(tree.name)}</h3><p class="mini" title="${esc(tree.blurb)}">${esc(tree.blurb)}</p>${items.map((pol) => `<p title="${esc(pol.blurb)}"><b>${esc(pol.name)}</b>${p.policies.includes(pol.id) ? " · kept" : ""}${canTakePolicy(p, pol) ? `<br><button data-act="policy" data-id="${pol.id}">Adopt</button>` : ""}</p>`).join("")}</div>`;
      }).join("")}
    </div>`;
}

function techSheet(g: Game, p: Player) {
  const avail = new Set(availableTechs(p).map((t) => t.id));
  return `<button class="ghost" data-act="close">Close</button><h2>The record of arts</h2>
    <div class="techs">${TECHS.map((t) => {
      const on = p.techs.includes(t.id);
      const now = p.research === t.id;
      const lock = !on && !avail.has(t.id) && t.cost > 0;
      const open = avail.has(t.id) && !on && !now;
      const tag = open ? "button" : "div";
      return `<${tag} class="tech ${on ? "on" : ""} ${now ? "now" : ""} ${lock ? "lock" : ""}" style="left:${t.col * 160}px;top:${t.row * 88}px" ${open ? `data-act="research" data-id="${t.id}"` : ""} title="${esc(t.blurb)}"><b>${esc(t.name)}</b><br>${on ? "known" : now ? "researching" : t.cost + " beakers"}</${tag}>`;
    }).join("")}</div>`;
}

function ledgerSheet(g: Game, p: Player) {
  const led = forecast(g, p);
  return `<button class="ghost" data-act="close">Close</button><h2>Ledger</h2>
    <p>${esc(led.growthNote)}</p>
    <div class="grid3">
      <div class="panel"><h3>Gold this turn</h3>
        <div>City gold ${led.cityGold} → taxed ${led.cityGoldTaxed}</div>
        <div>Trade ${led.tradeGold} · roads ${led.connGold} · vice ${led.viceGold}</div>
        <div>After prices ${led.afterInflation}</div>
        <div>Upkeep units ${led.unitUpkeep} · buildings ${led.bldgUpkeep} · interest ${led.interest} (${(led.rate * 100).toFixed(1)}%)</div>
        <b>Net ${led.net}</b></div>
      <div class="panel"><h3>Tax</h3>
        <p>Now: ${p.tax}.</p>
        ${(["tithe", "assessment", "levy"] as const).filter((t) => t !== p.tax).map((t) => `<p><button data-act="tax" data-id="${t}">${t}</button></p>`).join("")}
        <p class="mini">Tithe pleases the commons and starves the treasury. Levy does the opposite and the merchants remember.</p></div>
      <div class="panel"><h3>Coin</h3>
        <p>Now: ${p.stance === "hard" ? "Hard coin" : p.stance === "sound" ? "Sound standard" : "Open mint"}.</p>
        ${(["hard", "sound", "open"] as const).filter((t) => t !== p.stance).map((t) => `<p><button data-act="stance" data-id="${t}">${t === "hard" ? "Hard coin" : t === "sound" ? "Sound standard" : "Open mint"}</button></p>`).join("")}
        <p class="mini" title="Open mint hurries workshops and feeds unrest. Hard coin keeps trade and slows the army.">Debt ${p.debt}.</p>
        ${p.techs.includes("currency") && p.debt + RULES.bond <= RULES.debtCap ? `<button data-act="borrow">Issue ${RULES.bond} bond</button>` : ""}
        ${p.debt > 0 && p.gold > 0 ? `<button data-act="repay">Repay</button>` : ""}
        ${p.austerity ? `<p>Austerity ${p.austerity} turns.</p>` : ""}
      </div>
    </div>
    <ul>${led.effects.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`;
}

function citySheet(g: Game, p: Player) {
  const city = g.cities.find((c) => c.id === (ui.city ?? p.capitalId));
  if (!city || city.ownerId !== p.id) return `<button data-act="close">Close</button><p>No city selected.</p>`;
  const rep = cityReport(g, p, city);
  const units = Object.values(UNITS).filter((u) => u.build);
  const bldgs = [...BUILDINGS, ...WONDERS, ...PROJECTS];
  const growth = rep.growTurns == null ? "not growing" : `${rep.growTurns} turns to grow`;
  return `<div class="cityscreen">
    <div class="cityleft">
      <div class="cityyields">
        <h2>${esc(city.name)}${city.capital ? " · capital" : ""}</h2>
        <p>Size <b>${city.pop}</b> · ${growth}</p>
        <p>Food <b>${rep.yields.food}</b> (eats ${rep.eat}, ${rep.surplus >= 0 ? "+" : ""}${rep.surplus}) · Hammers <b>${rep.prod}</b> · Gold <b>${rep.yields.gold}</b></p>
        <p>Science <b>${rep.yields.sci}</b> · Culture <b>${rep.yields.cul}</b> · Faith <b>${rep.yields.faith}</b> · Strength <b>${rep.strength}</b></p>
        <p class="mini">Culture mix: ${esc(mixLine(g, city.id) || "not yet counted")}. Worked tiles stay marked on the map.</p>
        <div class="row">
          <button data-act="tenure" data-id="free">Free holdings</button>
          <button data-act="tenure" data-id="noble">Noble estates</button>
          <button data-act="tenure" data-id="church">Church lands</button>
          <button data-act="tenure" data-id="crown">Crown lands</button>
        </div>
      </div>
      <div class="panel"><h3>Buildings</h3>
        ${city.buildings.map((id) => `<p>${esc(BLDG_BY[id]?.name ?? id)}</p>`).join("") || "<p class=\"mini\">None yet.</p>"}
      </div>
    </div>
    <div class="cityright">
      <div class="panel"><h3>Production</h3>
        ${city.queue.length ? "" : `<button data-act="idle-city" data-id="${city.id}">Leave the workshops idle</button>`}
        ${city.queue.map((q, i) => `<p>${esc(nameOf(q))}${i === 0 && rep.prodTurns ? ` · ${rep.prodTurns} turns` : ""} <button data-act="dequeue" data-id="${i}">Remove</button></p>`).join("") || "<p class=\"mini\">Queue empty.</p>"}
        <p class="mini">${city.prodBox} hammers stored.</p>
        <h3>Build</h3>
        ${units.map((u) => rowBuild(g, p, city.id, { kind: "unit", id: u.id }, u.name)).join("")}
        ${bldgs.filter((b) => !b.wonder && !b.project).map((b) => rowBuild(g, p, city.id, { kind: "bldg", id: b.id }, b.name)).join("")}
        ${bldgs.filter((b) => b.wonder || b.project).map((b) => rowBuild(g, p, city.id, { kind: b.project ? "project" : "bldg", id: b.id }, b.name)).join("")}
      </div>
    </div>
  </div>`;
}

function rowBuild(g: Game, p: Player, _cityId: string, item: QueueItem, label: string) {
  const city = g.cities.find((c) => c.id === _cityId)!;
  if (queueReason(g, p, city, item)) return "";
  const buy = canPurchase(g, p, city, item);
  const why = queueReason(g, p, city, item);
  const spec = item.kind === "unit" ? `${UNITS[item.id]?.notes ?? ""} Cost ${UNITS[item.id]?.cost ?? "?"} hammers. Upkeep ${UNITS[item.id]?.maint ?? 0} gold.` : `${BLDG_BY[item.id]?.note ?? ""} Cost ${BLDG_BY[item.id]?.cost ?? "?"} . Upkeep ${BLDG_BY[item.id]?.maint ?? 0} gold.`;
  if (why) return `<p class="hasspec" title="${esc(spec)}">${esc(label)} <span class="mini">${esc(why)}</span></p>`;
  return `<p class="hasspec" title="${esc(spec)}">${esc(label)} <button data-act="enqueue" data-kind="${item.kind}" data-id="${item.id}">Queue</button>${buy ? ` <button data-act="buy" data-kind="${item.kind}" data-id="${item.id}" title="${goldCost(g, p, item)} gold. ${esc(spec)}">Buy</button>` : ""}</p>`;
}

function canPurchase(g: Game, p: Player, city: City, item: QueueItem) {
  if (item.kind === "bldg" && BLDG_BY[item.id]?.wonder) return false;
  if (item.kind === "project") return false;
  if (item.kind === "unit" && item.id === "settler" && city.pop < 2) return false;
  if (item.kind === "unit") {
    const need = UNITS[item.id]?.need;
    if (need && usedSupply(g, p, need) + 1 > supplyOf(g, p, need)) return false;
  }
  return p.gold >= goldCost(g, p, item);
}

function instActs(p: Player, id: "church" | "university", body: Player["order"]["institutions"][number]) {
  const out: string[] = [];
  if (id === "university" && !body.founded && p.gold >= 45) out.push(`<button data-act="influence" data-kind="${id}" data-id="found">Endow a hall</button>`);
  if (!body.founded) return out.join("");
  if (p.gold >= 40) out.push(`<button data-act="influence" data-kind="${id}" data-id="endow" title="40 gold. Healthier, and less obedient.">Endow</button>`);
  if (p.gold >= 30) out.push(`<button data-act="influence" data-kind="${id}" data-id="appoint" title="30 gold. A friend in the chair. Competence falls.">Appoint</button>`);
  if (p.gold >= 15) out.push(`<button data-act="influence" data-kind="${id}" data-id="pressure" title="15 gold. They go quiet, and the seal looks smaller.">${id === "church" ? "Pressure" : "Censor"}</button>`);
  if (p.gold >= 20) out.push(`<button data-act="influence" data-kind="${id}" data-id="privilege" title="20 gold. Their blessing, and more independence.">Privilege</button>`);
  return out.join("");
}

function diploSheet(g: Game, p: Player) {
  const others = g.players.filter((o) => o.id !== p.id);
  const offers = g.offers.filter((o) => o.toId === p.id);
  return `<button class="ghost" data-act="close">Close</button><h2>Diplomacy</h2>
    ${offers.map((o) => `<p>${esc(o.text)} <button data-act="accept" data-id="${o.id}">Accept</button> <button data-act="reject" data-id="${o.id}">Refuse</button></p>`).join("")}
    <div class="grid3">${others.map((o) => {
      const met = p.met.includes(o.id);
      return `<div class="panel"><h3 style="color:${CIV_BY[o.civId]?.color}">${esc(civName(o))}</h3>
        <div class="mini">${met ? `${CIV_BY[o.civId]?.leader} · mood ${p.opinion[o.id] ?? 0} · power ${power(g, o)} · distance ${unifyDistance(p, o)}` : "Not yet met."}</div>
        <div class="row">${met ? diploActs(g, p, o) : unmetActs(p, o)}</div>
      </div>`;
    }).join("")}</div>`;
}

function tradeSheet(g: Game, p: Player) {
  const mine = citiesOf(g, p.id);
  const routes = g.routes.filter((r) => r.ownerId === p.id);
  return `<button class="ghost" data-act="close">Close</button><h2>Trade · ${routes.length}/${tradeSlots(g, p)}</h2>
    ${routes.map((r) => {
      const a = g.cities.find((c) => c.id === r.fromId);
      const b = g.cities.find((c) => c.id === r.toId);
      return `<p>${esc(a?.name ?? "?")} → ${esc(b?.name ?? "?")} · ${r.left}t · gold ${r.baseGold} food ${r.food} prod ${r.prod} <button data-act="cancel-route" data-id="${r.id}">Recall</button></p>`;
    }).join("")}
    ${routes.length < tradeSlots(g, p) ? `<div class="row">${mine.map((c) => g.cities.filter((o) => o.id !== c.id && !g.routes.some((r) => r.ownerId === p.id && ((r.fromId === c.id && r.toId === o.id) || (r.fromId === o.id && r.toId === c.id)))).map((o) => `<button data-act="route" data-from="${c.id}" data-to="${o.id}">${esc(c.name)} to ${esc(o.name)}</button>`).join("")).join("")}</div>` : ""}`;
}

function recordSheet(g: Game, p: Player) {
  return `<button class="ghost" data-act="close">Close</button><h2>The record</h2>
    <p>Domination: hold every original capital. Science: research the Continuity Thesis and build the Engine. Culture and a congress are not yet commissioned.</p>
    ${g.players.map((o) => `<p><b>${esc(civName(o))}</b> · score ${scoreOf(g, o)} · cities ${citiesOf(g, o.id).length} · techs ${o.techs.length} · host ${formatMen(hostOf(g, o).cap)} cap${o.eliminated ? " · fallen" : ""}</p>`).join("")}
    <h3>Tourism</h3>
    ${g.players.filter((o) => o.id !== p.id).map((o) => {
      const inf = influence(p, o);
      return `<p>${esc(civName(o))}: ${inf.level} (${Math.round(inf.ratio * 100)}% of their culture)</p>`;
    }).join("")}
    <div class="row"><button data-act="saves">Save / load</button></div>`;
}

function saveSheet() {
  const slots = listSlots();
  const auto = autosaveSummary();
  const ask = ui.confirm;
  const row = (n: number, summary: { name: string; turn: number; era: string; savedAt: number } | null) => {
    const asking = ask?.n === n;
    return `<div class="slot">
      <div><b>Slot ${n}</b> · ${summary ? `${esc(summary.name)} · turn ${summary.turn} · ${esc(summary.era)} · ${esc(formatWhen(summary.savedAt))}` : "Empty"}</div>
      <div class="row">
        ${asking && ask.kind === "save" ? `<span class="mini">Overwrite slot ${n}? The record stored there will be replaced.</span><button data-act="save-slot" data-id="${n}">Overwrite</button><button data-act="cancel-confirm">Cancel</button>` : ""}
        ${asking && ask.kind === "delete" ? `<span class="mini">Delete slot ${n}? This removes it from this browser.</span><button data-act="delete-slot" data-id="${n}">Delete</button><button data-act="cancel-confirm">Cancel</button>` : ""}
        ${asking ? "" : `<button data-act="save-slot" data-id="${n}">Save here</button>${summary ? `<button data-act="load-slot" data-id="${n}">Load</button><button data-act="delete-slot" data-id="${n}">Delete</button>` : ""}`}
      </div>
    </div>`;
  };
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Save / load</h2>
    <p>Ten slots, plus an autosave written at the end of every turn. They stay in this browser. A newer version of the game fills in missing fields and does not throw a record away.</p>
    ${ui.note ? `<p><b>${esc(ui.note)}</b></p>` : ""}
    <div class="slot">
      <div><b>Autosave</b> · ${auto ? `${esc(auto.name)} · turn ${auto.turn} · ${esc(auto.era)} · ${esc(formatWhen(auto.savedAt))}` : "None yet"}</div>
      <div class="row">${auto ? `<button data-act="load-auto">Load autosave</button>` : ""}</div>
    </div>
    ${slots.map((s) => row(s.n, s.summary)).join("")}`;
}

function titleScreen() {
  const saved = hasContinue();
  return `<div class="title-card">
    <div class="kicker">A record of rule</div>
    <p class="mono">SPOC</p>
    <h1>Security, Prosperity, Order, and Continuity</h1>
    <p class="lede">Found a realm, then try to keep it. Coin, creed, and the host all spend the same legitimacy. Nothing you raise is free of rot.</p>
    <div class="startbar">
      <div>Selected: <b>${esc(TRIBES.find((t) => t.id === ui.civ)?.name ?? ui.civ)}</b><br><span class="mini">${esc(folkLabel(TRIBES.find((t) => t.id === ui.civ) ?? TRIBES[0]))}. Organized churches and law-schools come later.</span></div>
      <label>Seed <input id="seed" value="${esc(ui.seed)}" /></label>
      <button class="end" data-act="begin">Start Game</button>
      <button class="end soft" data-act="saves">Load</button>
      ${saved ? `<button class="end soft" data-act="continue">Continue</button>` : ""}
    </div>
    <div class="row"><button data-act="size" data-id="small">Small 112</button><button data-act="size" data-id="normal">Normal 144</button><button data-act="size" data-id="large">Large 176</button><span class="maplabel">Map: ${ui.size}. ${ui.size === "small" ? "20" : ui.size === "large" ? "36" : "30"} tribes.</span></div>
    <div class="tribes">${[...new Set(ROSTER.map((r) => r.sphere))].map((sphere) => `<h3>${esc(sphere)}</h3><div class="civs">${ROSTER.filter((r) => r.sphere === sphere).map((r) => `<button class="civ ${ui.civ === r.id ? "on" : ""}" data-act="pick" data-id="${r.id}" title="${esc(r.trait)}"><b>${esc(r.name)}</b><span class="tags"><i>${esc(r.people)}</i><i>${esc(r.folk)}</i><i>${esc(r.difficulty)}</i></span><span class="clamp">${esc(r.home)}. Pop ${r.pop} · Mil ${r.mil} · Econ ${r.econ}. ${esc(r.terrain)}. ${esc(r.trait)}</span></button>`).join("")}</div>`).join("")}</div>
  </div>`;
}

function nameOf(q: QueueItem) {
  if (q.kind === "unit") return UNITS[q.id]?.name ?? q.id;
  return BLDG_BY[q.id]?.name ?? q.id;
}

function onClick(ev: Event, canvas: HTMLCanvasElement) {
  const t = (ev.target as HTMLElement).closest("[data-act]") as HTMLElement | null;
  if (t && ui.g && !t.closest("#title")) {
    act(t.dataset.act || "", t);
    ui.dirty = true;
    return;
  }
  if (t && !ui.g) {
    titleAct(t);
    ui.dirty = true;
    return;
  }
  if (!ui.g || ev.target !== canvas) return;
  const r = canvas.getBoundingClientRect();
  const me = ev as MouseEvent;
  if (ui.drag?.moved) return;
  const tile = tileAtScreen(ui.g, ui.cam, canvas.width, canvas.height, me.clientX - r.left, me.clientY - r.top);
  if (!tile) return;
  clickTile(tile);
  ui.dirty = true;
}

function titleAct(t: HTMLElement) {
  const id = t.dataset.id || "";
  if (t.dataset.act === "pick") ui.civ = id;
  if (t.dataset.act === "size") ui.size = (id as "small" | "normal" | "large") || "normal";
  if (t.dataset.act === "begin") {
    const seed = (document.getElementById("seed") as HTMLInputElement | null)?.value || ui.seed;
    try {
      start(newGame(seed, ui.civ, ui.size));
    } catch (err) {
      reportError(err instanceof Error ? `${err.message}\n${err.stack ?? ""}` : String(err));
    }
  }
  if (t.dataset.act === "continue") loadGame(readAutosave(), "No autosave is stored in this browser.");
  if (t.dataset.act === "saves" || t.dataset.act === "save-slot" || t.dataset.act === "load-slot" || t.dataset.act === "load-auto" || t.dataset.act === "delete-slot" || t.dataset.act === "cancel-confirm" || t.dataset.act === "close") {
    archiveAct(t.dataset.act, t);
  }
}

function start(g: Game) {
  ui.g = g;
  ui.screen = "none";
  ui.skip = [];
  ui.ack = "";
  const u = g.units.find((x) => x.ownerId === g.humanId && x.kind === "settler");
  if (u) centerOn(ui.cam, u.q, u.r);
  ui.dirty = true;
  maybeAdvance();
}

function clickTile(tile: Tile) {
  const g = ui.g!;
  const p = human(g);
  const u = selectedUnit();
  const stack = g.units.filter((x) => x.q === tile.q && x.r === tile.r && x.ownerId === p.id);
  if (u && u.ownerId === p.id && u.moves > 0 && !(stack[0] && stack[0].id === u.id && stack.length === 1)) {
    const foreign = g.units.find((o) => o.q === tile.q && o.r === tile.r && o.ownerId !== p.id) || g.cities.find((c) => c.q === tile.q && c.r === tile.r && c.ownerId !== p.id);
    if (foreign && isMil(u) && !p.warWith.includes(foreign.ownerId) && foreign.ownerId !== "barb") {
      ui.war = { ownerId: foreign.ownerId, q: tile.q, r: tile.r };
      return;
    }
    ripple(tile.q, tile.r);
    play("click");
    const before = { q: u.q, r: u.r };
    const standing = g.units.map((unit) => ({ id: unit.id, kind: unit.kind, ownerId: unit.ownerId, q: unit.q, r: unit.r }));
    const msg = orderUnit(g, u.id, tile.q, tile.r);
    for (const unit of standing) {
      if (g.units.some((live) => live.id === unit.id)) continue;
      const owner = g.players.find((pl) => pl.id === unit.ownerId);
      ghost({ kind: unit.kind, culture: artCulture(owner), color: owner ? (tribeOf(owner)?.color ?? "#ccc") : "#6b5344", q: unit.q, r: unit.r, t0: performance.now() });
    }
    if (u.q !== before.q || u.r !== before.r) { slide(u.id, [before, { q: u.q, r: u.r }]); play("move"); }
    if (msg && (msg.startsWith("Attack") || msg.includes("damage") || msg === "Struck." || msg === "Shot fired.")) { lunge(u.id, tile.q, tile.r); play("clash"); }
    if (msg && msg !== "Moved." && msg !== "On the way." && msg !== "Struck." && msg !== "Shot fired.") toast(g, msg);
    maybeAdvance();
    const city = g.cities.find((c) => c.q === tile.q && c.r === tile.r && c.ownerId === p.id);
    if (city) ui.city = city.id;
    return;
  }
  if (stack.length) {
    ui.sel = stack[0].id;
    ui.city = null;
    return;
  }
  const city = g.cities.find((c) => c.q === tile.q && c.r === tile.r);
  if (city && city.ownerId === p.id) {
    ui.city = city.id;
    ui.sel = null;
    return;
  }
  ui.sel = null;
  ui.city = null;
}

function act(name: string, t: HTMLElement) {
  const g = ui.g!;
  const p = human(g);
  const id = t.dataset.id || "";
  if (name === "close") {
    if (ui.screen === "regime" && p.regime) p.regime.notice = "";
    ui.screen = "none";
    ui.confirm = null;
  } else if (name === "end") end();
  else if (name === "saves" || name === "save-slot" || name === "load-slot" || name === "load-auto" || name === "delete-slot" || name === "cancel-confirm") archiveAct(name, t);
  else if (name === "defer") { ui.skip.push(id === "faction" ? `faction:${[...p.order.factions].sort((a, b) => a.mood - b.mood)[0]?.id ?? "nobles"}` : id); ui.screen = "none"; maybeAdvance(); }
  else if (name === "ack-crisis") { ui.ack = p.order.crisis?.text ?? "heard"; ui.screen = "none"; maybeAdvance(); }
  else if (name === "idle-city") { ui.skip.push(`city:${id}`); ui.screen = "none"; maybeAdvance(); }
  else if (name === "charter") { toast(g, chooseCharter(g, p, id, (t.dataset.kind as "equal") || "autonomy")); maybeAdvance(); }
  else if (name === "rename") { toast(g, chooseName(g, p, id, (t.dataset.kind as "keep") || "keep")); maybeAdvance(); }
  else if (name === "craft") { const o = playerBy(g, id); if (o) toast(g, craftOp(g, p, o, t.dataset.kind || "")); }
  else if (name === "defend") toast(g, defend(g, p, id, t.dataset.kind || ""));
  else if (name === "tech" || name === "order" || name === "creed" || name === "ledger" || name === "record" || name === "diplo" || name === "trade" || name === "faith" || name === "institutions" || name === "regime" || name === "saves" || name === "join" || name === "treasury" || name === "people") ui.screen = name as Screen;
  else if (name === "volume") { cycleVolume(); }
  else if (name === "anim") { cycleAnim(); }
  else if (name === "grid") { setGrid(!gridVisible()); }
  else if (name === "taxrate") toast(g, setNationTax(p, Number(id)));
  else if (name === "lever") toast(g, lever(p, (t.dataset.kind as InstId) || "church", (id as Lever) || "fund"));
  else if (name === "auto") toast(g, toggleAuto(p, (id as InstId) || "church"));
  else if (name === "proclaim") toast(g, proclaim(g, p, id));
  else if (name === "side") toast(g, chooseSide(g, p, id === "rebels" ? "rebels" : "old"));
  else if (name === "stateless" && (id === "agitate" || id === "sabotage")) toast(g, statelessExtra(g, p, id));
  else if (name === "stateless") toast(g, statelessAct(g, p, id, ui.city || ""));
  else if (name === "tenure") toast(g, setTenure(g, p, ui.city || p.capitalId || "", (id as "free") || "free"));
  else if (name === "status-up") toast(g, setStatus(p, id, 1));
  else if (name === "status-down") toast(g, setStatus(p, id, -1));
  else if (name === "stance") {
    const first = Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0];
    toast(g, first ? setDiaspora(p, first, id as "loyal") : "No subject community.");
  }
  else if (name === "policy-card") {
    const first = Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0] || p.tribeId;
    const text = crushPolicy(g, p, first, id === "erase" ? "erase" : "enslave", false);
    ui.note = text;
    toast(g, text);
  }
  else if (name === "policy-confirm") {
    const first = Object.keys((p as Player & { pockets?: Record<string, unknown> }).pockets ?? {})[0] || "";
    if (first) toast(g, crushPolicy(g, p, first, id === "erase" ? "erase" : "enslave", true));
  }
  else if (name === "exile") toast(g, spawnExile(g, p));
  else if (name === "watch") {
    const body = mindOf(p).bodies.find((b) => b.id === "watch");
    if (!body) return;
    if (p.gold < 20) toast(g, "The watch costs 20 gold.");
    else {
      p.gold -= 20;
      body.loyalty = Math.min(100, body.loyalty + 3);
      toast(g, body.loyalty > 70 && body.independence < 25 ? "The watch is funded. Past this point it becomes a secret police and drains trust." : "The watch is funded. Rival states find your institutions harder to buy.");
    }
  }
  else if (name === "union") { const o = playerBy(g, id); if (o) toast(g, peacefulUnion(g, p, o)); }
  else if (name === "vassal") { const o = playerBy(g, id); if (o) toast(g, offerVassal(g, p, o)); }
  else if (name === "marriage") { const o = playerBy(g, id); if (o) toast(g, offerMarriage(g, p, o)); }
  else if (name === "war-no") ui.war = null;
  else if (name === "war-yes" && ui.war) {
    const foe = playerBy(g, ui.war.ownerId);
    const tile = g.tiles.find((t) => t.q === ui.war!.q && t.r === ui.war!.r);
    const u = selectedUnit();
    if (foe) toast(g, declareWar(g, p, foe));
    ui.war = null;
    if (u && tile) {
      const msg = orderUnit(g, u.id, tile.q, tile.r);
      if (msg) toast(g, msg);
      flash(tile.q, tile.r);
    }
  }
  else if (name === "city") ui.screen = "city";
  else if (name === "found" && selectedUnit()) { foundNow(g, selectedUnit()!); maybeAdvance(); }
  else if (name === "fortify" && selectedUnit()) { doFortify(selectedUnit()!); maybeAdvance(); }
  else if (name === "sleep" && selectedUnit()) { doSleep(selectedUnit()!); maybeAdvance(); }
  else if (name === "skip" && selectedUnit()) { doSkip(selectedUnit()!); maybeAdvance(); }
  else if (name === "wake" && selectedUnit()) doWake(selectedUnit()!);
  else if (name === "disband" && selectedUnit()) disband(g, selectedUnit()!);
  else if (name === "raid" && selectedUnit()) toast(g, doRaid(g, selectedUnit()!));
  else if (name === "pillage" && selectedUnit()) toast(g, doPillage(g, selectedUnit()!));
  else if (name === "embark" && selectedUnit()) toast(g, doEmbark(g, selectedUnit()!));
  else if (name === "job" && selectedUnit()) toast(g, startJob(g, selectedUnit()!, id));
  else if (name === "vice") toast(g, setVice(g, p, id as Player["order"]["vice"]));
  else if (name === "muster") toast(g, setMuster(g, p, id as Player["order"]["muster"]));
  else if (name === "favor") toast(g, buyFavor(g, p, id as "nobles"));
  else if (name === "writ") toast(g, restoreTheWrit(g, p));
  else if (name === "proclaim") toast(g, proclaimLaws(p));
  else if (name === "influence") toast(g, influenceInstitution(p, (t.dataset.kind as "church") || "church", id));
  else if (name === "faith-step") toast(g, takeFaithStep(g, p, id));
  else if (name === "prop-folk") toast(g, propFolk(g, p));
  else if (name === "church-push") toast(g, pushChurch(g, p, (id as "donate") || "donate"));
  else if (name === "reform") toast(g, resolveReformation(g, p, (id as "reform") || "compromise"));
  else if (name === "indic-reform") toast(g, resolveIndicReform(g, p, id === "jain" ? "jain" : "buddhist"));
  else if (name === "rite") toast(g, patronizeSecondRite(p));
  else if (name === "hierarchy") toast(g, easeHierarchy(p, id === "ease" ? "ease" : "tighten"));
  else if (name === "heir") toast(g, nameHeir(p));
  else if (name === "tribute") toast(g, paySteppe(p));
  else if (name === "serf") toast(g, setSerfdom(p, id === "on"));
  else if (name === "policy") toast(g, adoptPolicy(g, p, id));
  else if (name === "research") { toast(g, setResearch(g, p, id)); if (p.research === id) { ui.screen = "none"; maybeAdvance(); } }
  else if (name === "tax") toast(g, setTax(g, p, id as Player["tax"]));
  else if (name === "stance") toast(g, setStance(g, p, id as Player["stance"]));
  else if (name === "borrow") toast(g, borrow(g, p));
  else if (name === "repay") toast(g, repay(g, p));
  else if (name === "war") {
    const o = playerBy(g, id);
    if (o) toast(g, declareWar(g, p, o));
  } else if (name === "peace") {
    const o = playerBy(g, id);
    if (o) makePeace(g, p, o);
  } else if (name === "deal") {
    const o = playerBy(g, id);
    if (!o) return;
    const lux = Object.entries(luxuryCopies(g, p)).find(([, n]) => n > 1)?.[0] ?? null;
    toast(g, proposeDeal(g, p, o, { goldGive: 20, goldAsk: 0, luxGive: lux, luxGet: null, peace: p.warWith.includes(o.id), borders: false }));
  } else if (name === "accept") toast(g, acceptOffer(g, id));
  else if (name === "reject") rejectOffer(g, id);
  else if (name === "enqueue" || name === "buy") {
    const city = g.cities.find((c) => c.id === ui.city);
    if (!city) return;
    const item: QueueItem = { kind: (t.dataset.kind as QueueItem["kind"]) || "unit", id };
    toast(g, name === "buy" ? buyItem(g, p, city, item) : enqueue(g, p, city, item));
    if (city.queue.length) { ui.screen = "none"; maybeAdvance(); }
  } else if (name === "dequeue") {
    const city = g.cities.find((c) => c.id === ui.city);
    if (city) dequeue(city, Number(id));
  } else if (name === "route") {
    toast(g, establishRoute(g, p, t.dataset.from || "", t.dataset.to || "", "food"));
  } else if (name === "cancel-route") cancelRoute(g, p, id);
  else if (name === "focus") {
    const city = g.cities.find((c) => c.id === ui.city);
    if (city) city.focus = id as typeof city.focus;
  }
}

function loadGame(g: Game | null, missing: string) {
  if (!g) {
    ui.note = missing;
    ui.screen = "saves";
    return;
  }
  boot(g);
  g.fx = [];
  for (const p of g.players) recomputeVision(g, p);
  start(g);
  ui.screen = "none";
  ui.confirm = null;
  ui.note = "";
}

function archiveAct(name: string, t: HTMLElement) {
  const n = Number(t.dataset.id || 0);
  if (name === "close") {
    ui.screen = "none";
    ui.confirm = null;
    return;
  }
  if (name === "cancel-confirm") {
    ui.confirm = null;
    return;
  }
  if (name === "saves") {
    ui.screen = "saves";
    ui.confirm = null;
    return;
  }
  if (name === "load-auto") {
    loadGame(readAutosave(), "No autosave is stored in this browser.");
    return;
  }
  if (name === "load-slot") {
    loadGame(readSlot(n), `Slot ${n} is empty or could not be read. It was left in place.`);
    return;
  }
  if (name === "save-slot") {
    if (!ui.g) {
      ui.note = "Open a record before saving into a slot.";
      ui.screen = "saves";
      return;
    }
    if (slotOccupied(n) && !(ui.confirm?.kind === "save" && ui.confirm.n === n)) {
      ui.confirm = { n, kind: "save" };
      ui.screen = "saves";
      return;
    }
    const err = writeSlot(ui.g, n);
    ui.note = err ?? `Slot ${n} now holds this record.`;
    ui.confirm = null;
    ui.screen = "saves";
    return;
  }
  if (name === "delete-slot") {
    if (!slotOccupied(n)) return;
    if (!(ui.confirm?.kind === "delete" && ui.confirm.n === n)) {
      ui.confirm = { n, kind: "delete" };
      ui.screen = "saves";
      return;
    }
    deleteSlot(n);
    ui.note = `Slot ${n} is empty.`;
    ui.confirm = null;
  }
}

function foundNow(g: Game, unit: Unit) {
  const q = unit.q;
  const r = unit.r;
  const text = foundCity(g, unit);
  const city = g.cities.find((c) => c.q === q && c.r === r);
  if (city) {
    const owner = g.players.find((p) => p.id === city.ownerId);
    beginSettle(city.q, city.r, city.name, (owner && tribeOf(owner)?.color) || "#b08a3e", city.pop);
    ui.city = city.id;
  }
  toast(g, text);
}

function toast(g: Game, text: string) {
  if (!text || text === "Done." || text === "Moved." || text === "Queued.") return;
  g.log.push({ turn: g.turn, text, kind: "info", toast: false });
  const bad = /cannot|costs|No |not |failed|short/i.test(text);
  showToast(text, bad);
  if (bad) play("error");
}

function end() {
  const g = ui.g;
  if (!g || g.victory) return;
  const p = human(g);
  const waiting = nextDecision(g, p, { defer: ui.skip, crisis: ui.ack });
  if (waiting) {
    focusDecision(waiting);
    return;
  }
  g.fx = [];
  endHumanTurn(g);
  ui.seen = 0;
  ui.skip = [];
  ui.ack = "";
  const err = writeAutosave(g);
  if (err) g.log.push({ turn: g.turn, text: err, kind: "bad", toast: false });
  const next = nextDecision(g, human(g), { defer: ui.skip, crisis: ui.ack });
  if (next) focusDecision(next);
}

function focusDecision(d: Decision) {
  const g = ui.g;
  if (!g) return;
  if (d.kind === "unit") {
    const u = g.units.find((x) => x.id === d.id);
    ui.sel = d.id;
    ui.city = null;
    ui.screen = "none";
    if (u) centerOn(ui.cam, u.q, u.r);
  } else if (d.kind === "research") ui.screen = "tech";
  else if (d.kind === "city") {
    const c = g.cities.find((x) => x.id === d.id);
    ui.city = d.id;
    ui.sel = null;
    ui.screen = "city";
    if (c) centerOn(ui.cam, c.q, c.r);
  } else if (d.kind === "join") ui.screen = "join";
  else if (d.kind === "faction" || d.kind === "crisis") ui.screen = "order";
  else if (d.kind === "institution") ui.screen = "institutions";
  else if (d.kind === "policy") ui.screen = "creed";
  else if (d.kind === "faith") ui.screen = "faith";
  else if (d.kind === "regime") ui.screen = "regime";
}

function maybeAdvance() {
  const g = ui.g;
  if (!g) return;
  const d = nextDecision(g, human(g), { defer: ui.skip, crisis: ui.ack });
  if (!d) return;
  if (d.kind === "unit" && ui.sel === d.id) return;
  focusDecision(d);
}

function cycle() {
  const g = ui.g;
  if (!g) return;
  const list = unitsOf(g, human(g).id).filter((u) => needsOrders(g, u));
  if (!list.length) return;
  const i = Math.max(0, list.findIndex((u) => u.id === ui.sel));
  const n = list[(i + 1) % list.length];
  ui.sel = n.id;
  centerOn(ui.cam, n.q, n.r);
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

void previewPath;
void playerBy;
void RESOURCES;

(window as unknown as { __spoc: unknown }).__spoc = {
  begin(civ: string, seed: string, size?: "small" | "normal" | "large") {
    start(newGame(seed || "shot", civ || "franks", size || "small"));
  },
  game() {
    return ui.g;
  },
  warmArt() {
    const looks = ["med", "north", "steppe", "east", "africa", "americas"] as const;
    const eras = ["tribal", "ancient", "medieval", "renaissance", "industrial"];
    for (const look of looks) {
      for (const era of eras) {
        for (const pop of [2, 5, 10, 16]) {
          citySprite(look, era, pop, "#c4a36a", pop > 8, ["walls", "temple"], false);
        }
      }
    }
    for (const kind of ["forest", "conifer", "palm", "hill", "mountain"] as const) {
      for (let v = 0; v < 6; v++) treeSprite(kind, v);
    }
    for (const kind of ["fort", "castle", "starfort"]) fortSprite(kind, "#c4a36a");
    return atlasEntries().map((e) => ({ key: e.key, png: e.canvas.toDataURL("image/png") }));
  },
  open(screen: Screen) {
    ui.screen = screen;
    ui.dirty = true;
  },
  found() {
    const g = ui.g;
    if (!g) return "no game";
    const u = g.units.find((x) => x.ownerId === g.humanId && x.kind === "settler");
    if (!u) return "no settler";
    const q = u.q;
    const r = u.r;
    const text = foundCity(g, u);
    const city = g.cities.find((c) => c.q === q && c.r === r) ?? g.cities.find((c) => c.ownerId === g.humanId);
    if (city) {
      ui.city = city.id;
      const owner = g.players.find((p) => p.id === city.ownerId);
      beginSettle(city.q, city.r, city.name, (owner && tribeOf(owner)?.color) || "#b08a3e", city.pop);
      centerOn(ui.cam, city.q, city.r);
    }
    ui.dirty = true;
    return text;
  },
  succeed(by: string) {
    const g = ui.g;
    if (!g) return "no game";
    const text = installSuccessor(g, human(g), by || "commons");
    ui.screen = "regime";
    ui.dirty = true;
    return text;
  },
  demoJoin() {
    const g = ui.g;
    if (!g) return "no game";
    const p = human(g);
    const city = g.cities.find((c) => c.ownerId === p.id);
    const other = g.players.find((o) => o.id !== p.id);
    if (!city || !other) return "need a city";
    g.pending.push({
      id: "demo-join",
      cityId: city.id,
      fromId: other.id,
      fromName: other.stateName,
      distance: 36,
    });
    ui.screen = "join";
    ui.dirty = true;
    return "join";
  },
  async poses() {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error("unit art"));
      im.src = "./art/units/norse/warrior.png";
    });
    const poses = ["idle", "walk", "attack", "hit", "death", "fortify", "found"];
    const c = document.createElement("canvas");
    c.width = 700;
    c.height = 160;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#243024";
    ctx.fillRect(0, 0, 700, 160);
    poses.forEach((pose, i) => {
      const frame = portraitFrame(img, "#3d6ea8", pose, pose === "walk" ? 1 : 0, 92);
      ctx.drawImage(frame, 18 + i * 96, 18);
      ctx.fillStyle = "#f4ead7";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pose, 50 + i * 96, 148);
    });
    return c.toDataURL("image/png");
  },
  look(q: number, r: number, z = 1.7) {
    if (!ui.g) return "no game";
    centerOn(ui.cam, q, r);
    ui.cam.z = z;
    ui.dirty = true;
    return "ok";
  },
  pose(kind: "city" | "era" | "grow" | "tribe" | "look", value: string | number) {
    const g = ui.g;
    if (!g) return "no game";
    const p = human(g);
    const city = g.cities.find((c) => c.ownerId === p.id);
    if (kind === "tribe") {
      p.tribeId = String(value);
      const settler = g.units.find((u) => u.ownerId === p.id);
      if (city) centerOn(ui.cam, city.q, city.r);
      else if (settler) centerOn(ui.cam, settler.q, settler.r);
    }
    if (city && kind === "grow") city.pop = Number(value) || 1;
    if (city && kind === "city") {
      city.buildings = String(value).split(",").filter(Boolean);
      city.capital = true;
    }
    if (kind === "era") g.turn = Number(value) || g.turn;
    if (kind === "look") forceLook(String(value) as CityLook);
    ui.cam.z = 1.55;
    ui.dirty = true;
    return "ok";
  },
  strip() {
    const g = ui.g;
    if (!g) return "no game";
    const p = human(g);
    if (g.victory && g.victory.kind !== "defeat") g.victory = null;
    const foe = g.players.find((o) => o.id !== p.id && !o.eliminated);
    if (!foe) return "no foe";
    for (const city of g.cities.filter((c) => c.ownerId === p.id)) {
      const bag = city as typeof city & { peopleId?: string; realm?: { mix: Record<string, number> } };
      bag.peopleId = p.tribeId;
      bag.realm = { mix: { [p.tribeId]: city.pop } };
      city.ownerId = foe.id;
      city.capital = false;
      for (const t of g.tiles) if (t.cityId === city.id) t.ownerId = foe.id;
    }
    p.capitalId = null;
    for (const u of [...g.units]) if (u.ownerId === p.id && u.kind !== "settler") g.units = g.units.filter((x) => x.id !== u.id);
    g.units = g.units.filter((u) => !(u.ownerId === p.id && u.kind === "settler"));
    const mind = mindOf(p);
    mind.stateless = true;
    ui.dirty = true;
    return mind.stateless ? "stateless" : "failed";
  },
  turns(n: number) {
    const g = ui.g;
    if (!g) return;
    autoplay(g, n);
    ui.screen = "none";
    ui.dirty = true;
  },
  statelessTurns(n: number) {
    const g = ui.g;
    if (!g) return;
    for (let i = 0; i < n; i++) {
      const ending = g.victory as { kind: string } | null;
      if (ending?.kind === "defeat") break;
      g.victory = null;
      autoplay(g, 1);
      const after = g.victory as { kind: string } | null;
      if (after && after.kind !== "defeat") g.victory = null;
    }
    ui.screen = "none";
    ui.dirty = true;
  },
};