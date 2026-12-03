import {
  attackCity,
  buyFavor,
  buyItem,
  cancelRoute,
  civName,
  declareWar,
  dequeue,
  disband,
  doFortify,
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
import { BLDG_BY, BUILDINGS, CIV_BY, PANTHEONS, POLICIES, PROJECTS, RESOURCES, RULES, TECHS, TECH_BY, TREES, UNITS, WONDERS, policyCost } from "./game/data";
import { nextDecision, type Decision } from "./game/guide";
import { chooseCharter, chooseName } from "./game/incorporation";
import { folkLabel, SPHERES, TRIBES, tribeOf } from "./game/peoples";
import { craftOp, defend } from "./game/statecraft";
import { FAITH_BY, easeHierarchy, nameHeir, patronizeSecondRite, paySteppe, setSerfdom } from "./game/faiths";
import { edgesFor, pathOutline, resolveIndicReform, resolveReformation, takeFaithStep } from "./game/faithpath";
import { churchIdFor, membersOf, pushChurch } from "./game/worldchurch";
import { hexKey } from "./game/hex";
import { cohortMen, formatMen, hostOf } from "./game/host";
import {
  availableTechs,
  capitalOf,
  citiesOf,
  cityReport,
  clerk,
  describeTile,
  forecast,
  human,
  influence,
  isMil,
  legalJobs,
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
import { factionReport, orderCtx } from "./game/order";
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
import { endHumanTurn } from "./game/turn";
import type { Game, Player, QueueItem, Tile, Unit } from "./game/types";
import { centerOn, drawMap, tileAtScreen, type Cam } from "./render/map";

type Screen = "none" | "city" | "tech" | "order" | "creed" | "ledger" | "diplo" | "trade" | "record" | "faith" | "institutions" | "regime" | "saves" | "join";

interface UI {
  g: Game | null;
  cam: Cam;
  screen: Screen;
  sel: string | null;
  city: string | null;
  hover: { q: number; r: number } | null;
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
}

const ui: UI = {
  g: null,
  cam: { x: 0, y: 0, z: 1.05 },
  screen: "none",
  sel: null,
  city: null,
  hover: null,
  civ: "norse",
  seed: "ledger",
  diplo: null,
  dirty: true,
  seen: 0,
  drag: null,
  confirm: null,
  note: "",
  skip: [],
  ack: "",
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
      if (ui.g) drawMap(ctx, ui.g, ui.cam, { hover: ui.hover, reach: reach(), attack: attacks(), pulse: t / 400 });
      if (ui.dirty) {
        paint(root);
        ui.dirty = false;
      }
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
      ui.hover = t ? { q: t.q, r: t.r } : null;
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
    if (e.key === "f" && selectedUnit()) doFortify(selectedUnit()!);
    if (e.key === "t") ui.screen = "tech";
    if (e.key === "o") ui.screen = "order";
    ui.dirty = true;
  });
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
  hud.innerHTML = `
    <div class="top">
      <div class="brand">SPOC</div>
      <div class="chip"><span>Turn</span><b>${g.turn}</b></div>
      <div class="chip" data-act="tech"><span>Science</span><b>${led.science}/t ${tech ? tech.name : "choose"}${turns ? ` · ${turns}t` : ""}</b></div>
      <div class="chip" data-act="ledger"><span>Gold</span><b>${led.net >= 0 ? "+" : ""}${led.net} · ${p.gold}</b></div>
      <div class="chip hot" data-act="order"><span>True / seen</span><b>${Math.round(p.order.legitimacy)} / ${Math.round(p.order.consent)}</b></div>
      <div class="chip" data-act="order"><span>Cohesion</span><b>${Math.round(p.order.cohesion)}</b></div>
      <div class="chip" data-act="order"><span>Unrest</span><b>${p.order.unrest}</b></div>
      <div class="chip" data-act="order"><span>Host</span><b>${formatMen(host.fielded)}/${formatMen(host.cap)}</b></div>
      <div class="chip" data-act="creed"><span>Culture</span><b>${led.culture}/t${policyReady(p) ? " · creed" : ""}</b></div>
      <div class="chip" data-act="faith"><span>${esc(FAITH_BY[p.stateFaith]?.name.split(" ")[0] ?? "Faith")}</span><b>${p.faith} faith</b></div>
      <div class="chip" data-act="ledger"><span>Inflation</span><b>${p.inflation.toFixed(1)}%</b></div>
      <div class="spacer"></div>
      <button class="end soft" data-act="institutions">Institutions</button>
      <button class="end soft" data-act="saves">Saves</button>
      <button class="end soft" data-act="record">Record</button>
      <button class="end" data-act="end" title="${esc(decision?.advice ?? "Nothing is waiting. End the turn.")}">${decision ? esc(decision.button) : "End turn"}</button>
    </div>
    <div class="clerk" title="${esc(decision?.advice ?? "")}">${esc(g.victory ? g.victory.text : decision ? `${decision.prompt} ${decision.advice}` : clerk(g, p))}</div>
    <div class="dock">
      <div>${dockCard(g, p)}</div>
      <div class="log">${g.log.slice(-3).map((l) => `<div>${esc(l.text)}</div>`).join("")}</div>
    </div>`;
  modal.innerHTML = ui.screen === "none" ? "" : `<div class="sheet">${sheet(g, p)}</div>`;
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
    const jobs = u.kind === "worker" ? legalJobs(g, p, g.tiles.find((t) => t.q === u.q && t.r === u.r)!) : [];
    const strike = ui.hover ? previewStrike(g, u, ui.hover.q, ui.hover.r) : null;
    return `<div class="card"><h3>${esc(def.name)} · ${cohortMen(u.kind) ? formatMen(cohortMen(u.kind)) + " soldiers" : "civilian"}</h3>
      <div class="mini">${u.hp}/100 · moves ${u.moves}${u.fortify ? " · fortified" : ""}${def.need ? ` · needs ${def.need}` : ""}</div>
      <div class="mini">${esc(def.notes)}</div>
      ${strike ? `<div class="mini">${esc(strike)}</div>` : ""}
      <div class="row">
        ${u.kind === "settler" ? `<button data-act="found">Found city</button>` : ""}
        <button data-act="fortify">Fortify</button>
        <button data-act="sleep">Sleep</button>
        <button data-act="skip">Skip</button>
        <button data-act="wake">Wake</button>
        <button data-act="raid">Raid trade</button>
        <button data-act="disband">Disband</button>
        ${jobs.map((j) => `<button data-act="job" data-id="${j.id}">${esc(j.name)} (${j.turns})</button>`).join("")}
      </div></div>`;
  }
  if (city && city.ownerId === p.id) {
    const rep = cityReport(g, p, city);
    return `<div class="card"><h3>${esc(city.name)}${city.capital ? " · capital" : ""}${city.feudal ? " · lordship" : ""}${city.riot ? " · riot" : ""}</h3>
      <div class="mini">Pop ${city.pop} · food ${rep.yields.food - rep.eat >= 0 ? "+" : ""}${rep.yields.food - rep.eat} · prod ${rep.prod} · ${rep.growTurns ? `grows in ${rep.growTurns}` : "not growing"}</div>
      <div class="mini">${city.queue[0] ? `Building ${nameOf(city.queue[0])}${rep.prodTurns ? ` · ${rep.prodTurns}t` : ""}` : "Queue empty"}</div>
      <div class="row"><button data-act="city">City screen</button><button data-act="focus" data-id="balance">Balance</button><button data-act="focus" data-id="food">Food</button><button data-act="focus" data-id="prod">Hammers</button><button data-act="focus" data-id="gold">Gold</button></div></div>`;
  }
  if (tile) {
    return `<div class="card"><h3>Tile</h3><div class="mini">${describeTile(g, p, tile).map(esc).join(" · ")}</div></div>`;
  }
  return `<div class="card"><h3>${esc(CIV_BY[p.civId]?.name ?? "")}</h3><div class="mini">${esc(CIV_BY[p.civId]?.leader ?? "")}. Click a unit, then a tile. Right-drag to pan.</div></div>`;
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
  if (ui.screen === "regime") return regimeSheet(p);
  if (ui.screen === "saves") return saveSheet();
  return "";
}

function faithSheet(g: Game, p: Player) {
  const faith = FAITH_BY[p.stateFaith];
  const church = p.order.institutions.find((i) => i.id === "church");
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Faiths of the realm</h2>
    <p>State tradition: <b>${esc(faith?.name ?? p.stateFaith)}</b>. ${esc(faith?.kingship ?? "")}</p>
    <p class="mini">${esc(faith?.structure ?? "")} ${esc(faith?.doctrine ?? "")}</p>
    <div class="grid3">
      ${p.communities.map((c) => {
        const def = FAITH_BY[c.id];
        return `<div class="panel"><h3>${esc(def?.name ?? c.id)} · ${c.share}%</h3><p class="mini">${c.id === p.stateFaith ? "Majority. Its doctrine is in force." : "Minority. Its presence is a fact, not a costume."}</p><p class="mini">${esc(def?.doctrine ?? "")}</p></div>`;
      }).join("")}
    </div>
    <h3>The institution that carries it</h3>
    <p class="mini">${church ? `Power ${Math.round(church.power)} · independence ${Math.round(church.independence)} · health ${Math.round(church.health)} · corruption ${Math.round(church.corruption)} · attitude toward the ruler ${Math.round(church.attitude)}` : "No institution."} Sectarian tension ${Math.round(p.nation.sectarian)}. ${mech(p, "sanitation") ? `Sickness in the wards ${Math.round(p.nation.sickness)}.` : ""} ${mech(p, "hierarchy") ? `Varna rigidity ${Math.round(p.nation.hierarchy)}.` : ""}</p>
    <div class="row">
      ${mech(p, "pluralism") ? `<button data-act="rite">Patronize a second rite (35g)</button>` : ""}
      ${mech(p, "hierarchy") ? `<button data-act="hierarchy" data-id="ease">Ease rank</button><button data-act="hierarchy" data-id="tighten">Enforce rank</button>` : ""}
      ${mech(p, "primogeniture") ? `<button data-act="heir">Name an heir (40g)</button>` : ""}
      ${mech(p, "steppe") ? `<button data-act="tribute">Set aside steppe tribute (35g)</button>` : ""}
      ${mech(p, "serfdom") ? `<button data-act="serf" data-id="${p.nation.serfdom ? "off" : "on"}">${p.nation.serfdom ? "Lift serfdom" : "Restore serfdom"}</button>` : ""}
    </div>
    <h3>The path</h3>
    <p class="mini">Faith does not jump. Each stage is a decision. Households stay on the old rite. A rotten institution, not a coin flip, is what opens a reform.</p>
    <ol class="path">
      ${pathOutline(p.faithRoot || p.stateFaith).map((row, i) => `<li><b>${i + 1}. ${esc(row.title)}</b><br><span class="mini">${esc(row.note)}</span></li>`).join("")}
    </ol>
    ${p.faithCrisis === "reformation" ? `<h3>The Reformation</h3><p>The Catholic institution's rot has come due. Wealth, simony, spoiled clergy, and thin true legitimacy. Choose.</p><div class="row"><button data-act="reform" data-id="reform">Back the reform</button><button data-act="reform" data-id="rome">Back Rome</button><button data-act="reform" data-id="compromise">Compromise</button></div>` : ""}
    ${p.faithCrisis === "indic-reform" ? `<h3>A reform of the Brahmin order</h3><div class="row"><button data-act="indic-reform" data-id="buddhist">Buddhism</button><button data-act="indic-reform" data-id="jain">Jainism</button></div>` : ""}
    <h3>The next stage</h3>
    ${edgesFor(g, p).map((row) => `<div class="panel"><h3>${esc(row.edge.title)}</h3><p class="mini">${esc(row.why)}</p><p class="mini">Faith ${row.edge.faithCost} · gold ${row.edge.goldCost} · from turn ${row.edge.minTurn}${row.edge.shrine ? " · shrine, temple, or a missionary" : ""}${row.edge.rot ? ` · rot ${row.edge.rot}` : ""}</p>${row.open ? `<button data-act="faith-step" data-id="${row.edge.id}">Take this stage</button>` : ""}</div>`).join("") || `<p class="mini">No further stage is open from ${esc(faith?.name ?? p.stateFaith)}.</p>`}
    <p class="mini">You are on <b>${esc(faith?.name ?? p.stateFaith)}</b>. A European folk start cannot become Catholic in one click. An Indic start cannot skip the Brahmin stage into a finished temple religion.</p>
    ${churchBlock(g, p)}`;
}

function churchBlock(g: Game, p: Player) {
  const id = churchIdFor(p.stateFaith);
  if (!id) return `<p class="mini">No international church holds you yet. Early Christianity and a folk rite are not the papacy.</p>`;
  const body = (g.churches ?? []).find((c) => c.id === id);
  if (!body) return "";
  const members = membersOf(g, id);
  return `<h3>${esc(body.name)}</h3><p>Shared rot ${Math.round(body.rot)} · wealth ${Math.round(body.wealth)} · legitimacy ${Math.round(body.legitimacy)}. Members: ${members.map((m) => esc(m.stateName)).join(", ") || "you"}.</p><p class="mini">What you donate, lobby, or tax is felt by every member. You influence this body. You do not own it.</p>
    <p>
      <button data-act="church-push" data-id="donate">Donate (30g)</button>
      <button data-act="church-push" data-id="lobby">Lobby (25g)</button>
      <button data-act="church-push" data-id="council">Back a council (40g)</button>
      <button data-act="church-push" data-id="bishops">Appoint bishops (20g)</button>
      <button data-act="church-push" data-id="tax">Tax the clergy</button>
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
      ${["suppress", "tolerate", "indulge"].map((v) => `<button data-act="vice" data-id="${v}" ${o.vice === v ? "disabled" : ""}>${v}</button>`).join("")}
    </div>
    <h3>The host · ${esc(host.label)} · ${formatMen(host.fielded)} / ${formatMen(host.cap)}</h3>
    <p class="mini">${esc(host.detail)} Iron sources ${host.iron}. Horse sources ${host.horses}. Strain ${Math.round(ctx.strain * 100)}%.</p>
    <div class="row">
      <button data-act="muster" data-id="mass" ${o.muster === "mass" ? "disabled" : ""}>Arm the commons</button>
      <button data-act="muster" data-id="elite" ${o.muster === "elite" ? "disabled" : ""}>Household warriors</button>
      ${o.feudal ? `<button data-act="writ">Restore the writ (90g)</button>` : ""}
    </div>
    <h3>The laws, and who believes them</h3>
    <p class="mini">Merit does not move when you pay a crier. Consent does, for a few turns.</p>
    <button data-act="proclaim">Proclaim the laws (25g)</button>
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
      ${faces.map((f) => `<div class="panel"><h3>${esc(f.name)}</h3><div class="${f.mood < -15 ? "mood-bad" : "mood-good"}">Mood ${Math.round(f.mood)} · power ${Math.round(f.power)}</div><p class="mini">${esc(f.why)}</p><button data-act="favor" data-id="${f.id}">Buy favor</button></div>`).join("")}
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
      <div class="row">
        ${id === "university" && !body.founded ? `<button data-act="influence" data-kind="${id}" data-id="found">Endow a hall (45g)</button>` : ""}
        <button data-act="influence" data-kind="${id}" data-id="endow">Endow (40g)</button>
        <button data-act="influence" data-kind="${id}" data-id="appoint">Appoint a friend (30g)</button>
        <button data-act="influence" data-kind="${id}" data-id="pressure">${id === "church" ? "Pressure the rites" : "Censor"} (15g)</button>
        <button data-act="influence" data-kind="${id}" data-id="privilege">Grant a privilege (20g)</button>
      </div>
    </div>`;
  };
  return `<button class="ghost" data-act="close">Close</button>
    <h2>Institutions</h2>
    <p>These are not buildings you own. They have an agenda, a competence, and a view of you. Funding makes them healthier and less obedient. Appointment buys a speech and breeds corruption. Pressure works once and costs the seal. A privilege buys their blessing and their independence.</p>
    <div class="grid3">${card("church")}${card("university")}</div>
    <h3>International churches</h3>
    <p class="mini">These are not yours. Every member realm feeds one rot, one treasury, and one legitimacy. Your bishops are only the local branch.</p>
    ${["latin", "orthodox", "ulama", "sangha", "brahmin"].map((id) => {
      const body = (g.churches ?? []).find((c) => c.id === id);
      if (!body) return "";
      const members = membersOf(g, id as "latin");
      if (!members.length && churchIdFor(p.stateFaith) !== id) return "";
      const mine = churchIdFor(p.stateFaith) === id;
      return `<div class="panel"><h3>${esc(body.name)}</h3>
        <p>Shared rot ${Math.round(body.rot)} · wealth ${Math.round(body.wealth)} · legitimacy ${Math.round(body.legitimacy)}${body.wave ? " · the break is open" : ""}</p>
        <p class="mini">Members: ${members.length ? members.map((m) => esc(m.stateName)).join(", ") : "none yet"}</p>
        ${mine ? `<div class="row">
          <button data-act="church-push" data-id="donate">Donate (30g)</button>
          <button data-act="church-push" data-id="lobby">Lobby (25g)</button>
          <button data-act="church-push" data-id="council">Back a council (40g)</button>
          <button data-act="church-push" data-id="bishops">Appoint bishops (20g)</button>
          <button data-act="church-push" data-id="tax">Tax the clergy</button>
        </div>` : ""}
      </div>`;
    }).join("")}
    <h3>Foreign hands</h3>
    <p class="mini">This is state against state. A captured church or university shifts its agenda toward the foreign court. The press is a lever, not yet its own body.</p>
    ${(p.craft?.holds ?? []).length ? (p.craft.holds).map((h) => {
      const who = g.players.find((o) => o.id === h.fromId);
      return `<p>${esc(h.target)} · ${esc(who ? civName(who) : "a state")} · strength ${Math.round(h.strength)}</p>`;
    }).join("") : "<p class=\"mini\">No foreign hold you know of.</p>"}
    <div class="row">
      <button data-act="defend" data-id="counter">Counter-intelligence (30g)</button>
      <button data-act="defend" data-id="patronage">Patronage (35g)</button>
      <button data-act="defend" data-id="purge">Purge (15g)</button>
      <button data-act="defend" data-id="loyalty">National loyalty (22g)</button>
      <button data-act="defer" data-id="institution">Not this turn</button>
    </div>
    <p class="mini">Guilds, banks, and courts are later bodies. Patronage and purge are how you answer a foreign patron now.</p>`;
}

function regimeSheet(p: Player) {
  const r = p.regime;
  if (!r) return `<button class="ghost" data-act="close">Close</button><p>The founding regime still holds the seal.</p>`;
  return `<button class="ghost" data-act="close">Close</button>
    <h2>${esc(r.name)}</h2>
    <p>Generation ${r.generation}, since turn ${r.since}. You are the nation's continuity, not the person who held the seal.</p>
    <p><b>${esc(r.basis)}</b></p>
    <p>${esc(r.notice || "The same regime still holds.")}</p>
    <p class="mini">Locked creeds: ${r.locked.length ? r.locked.join(", ") : "none"}. Counter-revolution ${r.resistance} turns, led by ${esc(r.faces[r.resist]?.name ?? r.resist)}.</p>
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
        return `<div class="panel"><h3>${esc(tree.name)}</h3><p class="mini">${esc(tree.blurb)}</p>${items.map((pol) => `<p><b>${esc(pol.name)}</b>${p.policies.includes(pol.id) ? " · kept" : ""}<br><span class="mini">${esc(pol.blurb)}</span><br>${p.policies.includes(pol.id) ? "" : `<button data-act="policy" data-id="${pol.id}">Adopt</button>`}</p>`).join("")}</div>`;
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
      return `<button class="tech ${on ? "on" : ""} ${now ? "now" : ""} ${lock ? "lock" : ""}" style="left:${t.col * 160}px;top:${t.row * 88}px" data-act="research" data-id="${t.id}"><b>${esc(t.name)}</b><br>${on ? "known" : t.cost + " beakers"}<br><span class="mini">${esc(t.blurb)}</span></button>`;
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
        ${["tithe", "assessment", "levy"].map((t) => `<p><button data-act="tax" data-id="${t}">${t}</button> ${p.tax === t ? "· current" : ""}</p>`).join("")}
        <p class="mini">Tithe pleases the commons and starves the treasury. Levy does the opposite and the merchants remember.</p></div>
      <div class="panel"><h3>Coin</h3>
        ${["hard", "sound", "open"].map((t) => `<p><button data-act="stance" data-id="${t}">${t === "hard" ? "Hard coin" : t === "sound" ? "Sound standard" : "Open mint"}</button> ${p.stance === t ? "· current" : ""}</p>`).join("")}
        <p class="mini">Open mint is debasement. It hurries workshops and feeds unrest. Hard coin keeps trade and slows the army.</p>
        <p>Debt ${p.debt}. <button data-act="borrow">Issue ${RULES.bond} bond</button> <button data-act="repay">Repay ${RULES.repay}</button></p>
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
  return `<button class="ghost" data-act="close">Close</button>
    <h2>${esc(city.name)}</h2>
    <button data-act="idle-city" data-id="${city.id}">Leave the workshops idle</button>
    <p>Pop ${city.pop} · food ${rep.yields.food} (eats ${rep.eat}) · hammers in ${rep.prod} · gold ${rep.yields.gold} · science ${rep.yields.sci} · culture ${rep.yields.cul} · faith ${rep.yields.faith} · strength ${rep.strength}</p>
    <p>Queue: ${city.queue.map((q, i) => `${nameOf(q)} <button data-act="dequeue" data-id="${i}">remove</button>`).join(" · ") || "empty"}</p>
    <div class="grid3">
      <div class="panel"><h3>Units</h3>${units.map((u) => rowBuild(g, p, city.id, { kind: "unit", id: u.id }, `${u.name} · ${cohortMen(u.id) ? formatMen(cohortMen(u.id)) : ""}`)).join("")}</div>
      <div class="panel"><h3>Buildings</h3>${bldgs.filter(b => !b.wonder && !b.project).map((b) => rowBuild(g, p, city.id, { kind: "bldg", id: b.id }, b.name)).join("")}</div>
      <div class="panel"><h3>Wonders</h3>${bldgs.filter(b => b.wonder || b.project).map((b) => rowBuild(g, p, city.id, { kind: b.project ? "project" : "bldg", id: b.id }, b.name)).join("")}</div>
    </div>`;
}

function rowBuild(g: Game, p: Player, _cityId: string, item: QueueItem, label: string) {
  const city = g.cities.find((c) => c.id === _cityId)!;
  const why = queueReason(g, p, city, item);
  return `<p>${esc(label)} ${why ? `<span class="mini">${esc(why)}</span>` : `<button data-act="enqueue" data-kind="${item.kind}" data-id="${item.id}">Queue</button> <button data-act="buy" data-kind="${item.kind}" data-id="${item.id}">Buy</button>`}</p>`;
}

function diploSheet(g: Game, p: Player) {
  const others = g.players.filter((o) => o.id !== p.id);
  const offers = g.offers.filter((o) => o.toId === p.id);
  return `<button class="ghost" data-act="close">Close</button><h2>Diplomacy</h2>
    ${offers.map((o) => `<p>${esc(o.text)} <button data-act="accept" data-id="${o.id}">Accept</button> <button data-act="reject" data-id="${o.id}">Refuse</button></p>`).join("")}
    <div class="grid3">${others.map((o) => {
      const met = p.met.includes(o.id);
      return `<div class="panel"><h3 style="color:${CIV_BY[o.civId]?.color}">${esc(civName(o))}</h3>
        <div class="mini">${met ? `${CIV_BY[o.civId]?.leader} · mood ${p.opinion[o.id] ?? 0} · power ${power(g, o)}` : "Not yet met."}</div>
        ${met ? `<div class="row"><button data-act="war" data-id="${o.id}">Declare war</button><button data-act="peace" data-id="${o.id}">Offer peace</button><button data-act="deal" data-id="${o.id}">Offer favor</button><button data-act="defend" data-id="pact" data-kind="${o.id}">Pact</button></div>
          <div class="row">
            <button data-act="craft" data-id="${o.id}" data-kind="fund-church">Fund their rites</button>
            <button data-act="craft" data-id="${o.id}" data-kind="fund-university">Fund their schools</button>
            <button data-act="craft" data-id="${o.id}" data-kind="fund-press">Pay pamphleteers</button>
            <button data-act="craft" data-id="${o.id}" data-kind="bribe-nobles">Bribe nobles</button>
            <button data-act="craft" data-id="${o.id}" data-kind="plant-agents">Plant agents</button>
            <button data-act="craft" data-id="${o.id}" data-kind="back-separatists">Back a pretender</button>
            <button data-act="craft" data-id="${o.id}" data-kind="export-ideology">Export ideology</button>
          </div>` : ""}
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
    <div class="row">${mine.map((c) => g.cities.filter((o) => o.id !== c.id).map((o) => `<button data-act="route" data-from="${c.id}" data-to="${o.id}">${esc(c.name)} to ${esc(o.name)}</button>`).join("")).join("")}</div>`;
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
    <div class="tribes">${SPHERES.map((s) => `<h3>${esc(s.name)}</h3><p class="mini">${esc(s.blurb)}</p><div class="civs">${TRIBES.filter((t) => t.sphere === s.id).map((t) => `<button class="civ ${ui.civ === t.id ? "on" : ""}" data-act="pick" data-id="${t.id}"><b>${esc(t.name)}</b> · ${esc(t.dialect)} · ${esc(folkLabel(t))}<br><span class="mini">${esc(t.blurb)}</span><br><span class="mini">${esc(t.challenges)}</span></button>`).join("")}</div>`).join("")}</div>
    <div class="startbar">
      <div>Selected: <b>${esc(TRIBES.find((t) => t.id === ui.civ)?.name ?? ui.civ)}</b><br><span class="mini">${esc(folkLabel(TRIBES.find((t) => t.id === ui.civ) ?? TRIBES[0]))}. Organized churches and law-schools come later.</span></div>
      <label>Seed <input id="seed" value="${esc(ui.seed)}" /></label>
      <button class="end" data-act="begin">Start Game</button>
      <button class="end soft" data-act="saves">Load</button>
      ${saved ? `<button class="end soft" data-act="continue">Continue</button>` : ""}
    </div>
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
  if (t.dataset.act === "begin") {
    const seed = (document.getElementById("seed") as HTMLInputElement | null)?.value || ui.seed;
    try {
      start(newGame(seed, ui.civ));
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
    const msg = orderUnit(g, u.id, tile.q, tile.r);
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
  else if (name === "tech" || name === "order" || name === "creed" || name === "ledger" || name === "record" || name === "diplo" || name === "trade" || name === "faith" || name === "institutions" || name === "regime" || name === "saves" || name === "join") ui.screen = name as Screen;
  else if (name === "city") ui.screen = "city";
  else if (name === "found" && selectedUnit()) { toast(g, foundCity(g, selectedUnit()!)); maybeAdvance(); }
  else if (name === "fortify" && selectedUnit()) { doFortify(selectedUnit()!); maybeAdvance(); }
  else if (name === "sleep" && selectedUnit()) { doSleep(selectedUnit()!); maybeAdvance(); }
  else if (name === "skip" && selectedUnit()) { doSkip(selectedUnit()!); maybeAdvance(); }
  else if (name === "wake" && selectedUnit()) doWake(selectedUnit()!);
  else if (name === "disband" && selectedUnit()) disband(g, selectedUnit()!);
  else if (name === "raid" && selectedUnit()) toast(g, doRaid(g, selectedUnit()!));
  else if (name === "job" && selectedUnit()) toast(g, startJob(g, selectedUnit()!, id));
  else if (name === "vice") toast(g, setVice(g, p, id as Player["order"]["vice"]));
  else if (name === "muster") toast(g, setMuster(g, p, id as Player["order"]["muster"]));
  else if (name === "favor") toast(g, buyFavor(g, p, id as "nobles"));
  else if (name === "writ") toast(g, restoreTheWrit(g, p));
  else if (name === "proclaim") toast(g, proclaimLaws(p));
  else if (name === "influence") toast(g, influenceInstitution(p, (t.dataset.kind as "church") || "church", id));
  else if (name === "faith-step") toast(g, takeFaithStep(g, p, id));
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

function toast(g: Game, text: string) {
  if (!text || text === "Done." || text === "Moved." || text === "Queued.") return;
  g.log.push({ turn: g.turn, text, kind: "info", toast: false });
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
  begin(civ: string, seed: string) {
    start(newGame(seed || "shot", civ || "hindustan"));
  },
  game() {
    return ui.g;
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
    const text = foundCity(g, u);
    const city = g.cities.find((c) => c.ownerId === g.humanId);
    if (city) {
      ui.city = city.id;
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
  turns(n: number) {
    const g = ui.g;
    if (!g) return;
    for (let i = 0; i < n; i++) {
      if (g.victory) break;
      endHumanTurn(g);
    }
    ui.screen = "none";
    ui.dirty = true;
  },
};