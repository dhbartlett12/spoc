import {
  attackCity,
  attackUnit,
  borrow,
  buyFavor,
  choosePantheon,
  doPillage,
  establishRoute,
  orderUnit,
  repay,
  setMuster,
  setStance,
  setTax,
  setVice,
  spawnUnit,
  tradeSlots,
} from "./actions";
import { PANTHEONS, RULES, UNITS } from "./data";
import { settleAi } from "./incorporation";
import { aiCraft } from "./statecraft";
import { aiFaithStep, aiFolk } from "./faithpath";
import { aiChurchPush } from "./worldchurch";
import { hexDist } from "./hex";
import { canExpand, canLegislate } from "./order";
import {
  BARB,
  at,
  capitalOf,
  citiesOf,
  cityAt,
  forecast,
  happiness,
  hasTech,
  isMil,
  neighborsOf,
  note,
  playerBy,
  unitsAt,
  unitsOf,
} from "./model";
import type { City, Game, Player, Unit } from "./types";
import { buildThreatMap } from "./ai/threat";
import { personalityOf, updateStrategy } from "./ai/strategy";
import { runDiplomacy, runLuxuryTrades } from "./ai/diplomacy";
import { controlGrowth, planCities, thinkPolicy, thinkResearch, thinkSpend } from "./ai/cities";
import { bestNearbyGain, settleContext } from "./ai/settle";
import { planOperations } from "./ai/operations";
import { runTactical } from "./ai/tactical";
import { actSettler, actWorker } from "./ai/workers";
import { peopleLevel } from "./ai/people";

/**
 * Layered AI orchestrator (Milestone 4: Civ 5 / Vox Populi architecture).
 * Preserves all SPOC layers: incorporation, money/laws, faith, statecraft, barbarians.
 */
export function aiAct(g: Game, p: Player) {
  if (p.eliminated) return;
  settleAi(g, p);

  // 1-2. Threat map & grand strategy
  const tm = buildThreatMap(g, p);
  updateStrategy(g, p, tm);

  // 3. Diplomacy (every 4 turns or while at war / mustering) + SPOC statecraft
  if ((g.turn + p.civId.length) % 4 === 0 || p.warWith.length > 0) {
    runDiplomacy(g, p, tm);
  }
  if ((g.turn + p.civId.length) % 8 === 0) {
    aiCraft(g, p);
  }

  // Seek luxury trades more often while unhappy.
  if ((g.turn + p.civId.length) % 4 === 2 && p.warWith.length === 0 && (happiness(g, p).total < 2 || peopleLevel(p) < 40)) {
    runLuxuryTrades(g, p);
  }

  // 4. Economy: research, money/laws, spending, faith, policies
  thinkResearch(g, p, tm);
  thinkMoney(g, p);
  thinkSpend(g, p, tm);
  thinkFaith(g, p);
  thinkPolicy(g, p);

  // 5. Homeland: city production scoring & trade
  planCities(g, p, tm);
  thinkTrade(g, p);

  // 6. Operations -> assign military units
  const orders = planOperations(g, p, tm);

  // 7. Tactical layer for military units, then settlers and workers
  runTactical(g, p, tm, orders);
  runCivilians(g, p, tm);

  // 8. SPOC incorporation
  settleAi(g, p);
  // Include cities founded or acquired during this turn, and any happiness change since planning.
  controlGrowth(g, p);
}

function runCivilians(g: Game, p: Player, tm: ReturnType<typeof buildThreatMap>) {
  const stuck = new Set<string>();
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const u of [...unitsOf(g, p.id)]) {
      if (stuck.has(u.id) || u.moves <= 0 || !g.units.includes(u)) continue;
      if (u.kind !== "settler" && u.kind !== "worker") continue;
      const before = u.moves;
      if (u.kind === "settler") actSettler(g, p, u, tm);
      else actWorker(g, p, u, tm);
      const still = g.units.find((x) => x.id === u.id);
      if (!still || still.moves < before) moved = true;
      else stuck.add(u.id);
    }
    if (!moved) break;
  }
}

export function automateWorker(g: Game, p: Player, u: Unit) {
  const tm = buildThreatMap(g, p);
  actWorker(g, p, u, tm);
}

/** Would lowering taxes give this civ enough projected happiness to found another city nearby? */
function expansionWouldFit(g: Game, p: Player): boolean {
  const ctx = settleContext(g, p);
  const cities = citiesOf(g, p.id);
  const diff = happiness(g, p, "tithe").total - happiness(g, p).total - (p.reform > 0 ? 0 : 2);
  let gain = 0;
  for (const c of cities) gain = Math.max(gain, bestNearbyGain(g, p, c, ctx));
  const existing = unitsOf(g, p.id).some((u) => u.kind === "settler");
  return ctx.happy + ctx.pending + diff + gain + (existing ? 0 : 1) - RULES.cityUnhappy - RULES.foundingPop * RULES.popUnhappy >= 0;
}

function thinkMoney(g: Game, p: Player) {
  const led = forecast(g, p);
  const pers = personalityOf(p);
  const happy = happiness(g, p).total;
  const commons = p.order.factions.find((f) => f.id === "commons")?.mood ?? 0;
  const merchants = p.order.factions.find((f) => f.id === "merchants")?.mood ?? 0;
  const clergy = p.order.factions.find((f) => f.id === "clergy")?.mood ?? 0;
  if (p.inflation > 18 && p.stance !== "hard" && g.turn >= p.stanceLock) setStance(g, p, "hard");
  else if (p.warWith.length && p.gold < 40 && p.inflation < 12 && p.order.legitimacy > 45 && p.stance !== "open" && g.turn >= p.stanceLock) setStance(g, p, "open");
  else if (!p.warWith.length && pers === "mercantile" && p.inflation < 10 && p.gold > 70 && p.stance !== "hard" && g.turn >= p.stanceLock) setStance(g, p, "hard");

  const people = peopleLevel(p);
  if (commons < -12 && p.tax === "levy" && !p.warWith.length && g.turn >= p.taxLock) setTax(g, p, "assessment");
  else if ((happy < 0 || people < 40) && p.tax !== "tithe" && g.turn >= p.taxLock) setTax(g, p, "tithe");
  // Lower taxes ahead of founding when that creates the happiness a waiting or planned Settler needs.
  else if (
    p.tax === "assessment" && g.turn >= p.taxLock && !p.warWith.length && p.debt <= 0 && led.net >= 4 &&
    citiesOf(g, p.id).length > 0 && citiesOf(g, p.id).length < 4 && happy >= 0 && happy < 6 &&
    peopleLevel(p) >= 40 && canExpand(p) &&
    (unitsOf(g, p.id).some((u) => u.kind === "settler") || (g.turn <= 40 && citiesOf(g, p.id).length < 2 && happy >= 2)) &&
    expansionWouldFit(g, p)
  ) setTax(g, p, "tithe");
  else if (p.warWith.length && commons > -5 && happy >= 0 && p.order.legitimacy > 42 && p.tax !== "levy" && g.turn >= p.taxLock) setTax(g, p, "levy");
  else if (!p.warWith.length && p.order.legitimacy > 55 && commons > 0 && p.tax === "assessment" && pers !== "aggressive" && g.turn >= p.taxLock && g.turn > 10 && led.net >= 10) setTax(g, p, "tithe");
  else if (led.net < 6 && p.tax === "tithe" && g.turn >= p.taxLock && (happiness(g, p, "assessment").total >= 2 + (p.reform > 0 ? 0 : 2) || led.net < 0 || p.debt > 0 || p.gold < 30)) setTax(g, p, "assessment");

  if (canLegislate(p) && g.turn >= p.order.viceLock) {
    if (people < 40 && p.order.vice === "indulge") setVice(g, p, "tolerate");
    else if (pers === "pious" && p.order.vice === "indulge") setVice(g, p, "tolerate");
    else if (clergy < -20 && p.order.vice === "indulge") setVice(g, p, "tolerate");
    else if (pers !== "pious" && (commons < -15 || happy < -4) && p.order.vice === "suppress") setVice(g, p, "tolerate");
    else if (pers === "mercantile" && p.order.vice === "suppress" && p.order.legitimacy > 40) setVice(g, p, "tolerate");
  }
  if (canLegislate(p) && g.turn >= p.order.musterLock) {
    if (p.order.feudal && p.order.muster === "mass") setMuster(g, p, "elite");
    else if (!p.order.feudal && pers === "aggressive" && p.warWith.length && p.order.muster !== "mass") setMuster(g, p, "mass");
    else if (!p.order.feudal && pers === "pious" && !p.warWith.length && p.order.decadence < 20 && p.order.muster !== "elite") setMuster(g, p, "elite");
  }
  if (merchants < -25 && p.gold > 60) buyFavor(g, p, "merchants");
  if ((commons < -20 || happy < -5 || people < 40) && p.gold > 75) buyFavor(g, p, "commons");

  if (p.warWith.length && p.gold < 35 && p.debt < 60 && hasTech(p, "currency") && p.debt + RULES.bond <= RULES.debtCap) borrow(g, p);
  if (p.gold > 40 && p.debt > 0) repay(g, p);
  if (p.inflation > 30 && p.debt > 0 && p.gold > 90) repay(g, p);
}

function thinkFaith(g: Game, p: Player) {
  const pers = personalityOf(p);
  const pious = pers === "pious" || pers === "scholarly";
  const held = aiFolk(g, p, pious);
  if (held) note(g, `${p.stateName || "A realm"}: ${held}`, "info", false);
  const stepped = aiFaithStep(g, p, pious);
  if (stepped) note(g, `${p.stateName || "A realm"}: ${stepped}`, "info", false);
  const pushed = aiChurchPush(g, p, pious);
  if (pushed) note(g, `${p.stateName || "A realm"}: ${pushed}`, "info", false);
  if (p.pantheon || p.faith < RULES.pantheonFaith) return;
  const cap = capitalOf(g, p);
  if (!cap) return;
  let hills = 0;
  let rivers = 0;
  let wheat = 0;
  let camp = 0;
  let pasture = 0;
  let jungle = 0;
  let plant = 0;
  for (let dr = -2; dr <= 2; dr++) {
    for (let dq = -2; dq <= 2; dq++) {
      if (hexDist(0, 0, dq, dr) > 2) continue;
      const t = at(g, cap.q + dq, cap.r + dr);
      if (!t) continue;
      if (t.elev === "hill") hills += 1;
      if (t.riverEdges) rivers += 1;
      if (t.feature === "jungle" || t.feature === "forest") jungle += 1;
      if (t.resource === "wheat" || t.resource === "bananas") wheat += 1;
      if (t.resource === "deer" || t.resource === "ivory" || t.resource === "furs") camp += 1;
      if (t.resource === "horses" || t.resource === "cattle" || t.resource === "sheep") pasture += 1;
      if (["wine", "cotton", "spices", "silk", "dyes", "incense"].includes(t.resource ?? "")) plant += 1;
    }
  }
  let id = "hearth";
  if (pers === "scholarly") id = "messenger";
  else if (wheat) id = "sunFestival";
  else if (hills >= 2) id = "godOfCraft";
  else if (rivers >= 2) id = "riverRites";
  else if (camp) id = "huntress";
  else if (pasture) id = "openSky";
  else if (jungle >= 3) id = "sacredPath";
  else if (plant) id = "oralTradition";
  if (!PANTHEONS.some((x) => x.id === id)) id = "hearth";
  choosePantheon(g, p, id);
}

function thinkTrade(g: Game, p: Player) {
  const slots = tradeSlots(g, p);
  const have = g.routes.filter((r) => r.ownerId === p.id && r.left > 0).length;
  if (have >= slots) return;
  const from = capitalOf(g, p) ?? citiesOf(g, p.id)[0];
  if (!from) return;
  const internal = citiesOf(g, p.id).find((c) => c.id !== from.id);
  if (internal && p.order.unrest < 55) {
    const low = happiness(g, p).total <= 2 || peopleLevel(p) < 40;
    establishRoute(g, p, from.id, internal.id, low ? "prod" : "food");
    return;
  }
  let best: City | null = null;
  for (const c of g.cities) {
    if (c.ownerId === p.id) continue;
    const other = playerBy(g, c.ownerId);
    if (!other || !p.met.includes(other.id) || p.warWith.includes(other.id)) continue;
    if (!best || c.pop > best.pop) best = c;
  }
  if (best) establishRoute(g, p, from.id, best.id, "food");
}

export function earlyRaid(g: Game) {
  if (g.earlyRaid || g.turn < 10 || g.turn > 14) return;
  const you = g.players.find((p) => p.isHuman);
  if (!you || you.eliminated) return;
  const home = citiesOf(g, you.id)[0];
  if (!home) return;
  const close = g.units.find((u) => u.ownerId === BARB && hexDist(u.q, u.r, home.q, home.r) <= 5);
  if (close) {
    g.earlyRaid = true;
    const prey = unitsOf(g, you.id).slice().sort((a, b) => hexDist(a.q, a.r, close.q, close.r) - hexDist(b.q, b.r, close.q, close.r))[0];
    if (prey) orderUnit(g, close.id, prey.q, prey.r);
    note(g, "A brigand is moving on your lands.", "war", true);
    return;
  }
  const spot = g.tiles.find((t) => {
    const d = hexDist(t.q, t.r, home.q, home.r);
    return d >= 3 && d <= 4 && t.elev !== "mountain" && t.terrain !== "ocean" && t.terrain !== "coast" && t.terrain !== "lake" && !g.cities.some((c) => c.q === t.q && c.r === t.r) && !unitsAt(g, t.q, t.r).length;
  });
  if (!spot) return;
  const brute = spawnUnit(g, BARB, "brute", spot.q, spot.r);
  if (!brute) return;
  g.earlyRaid = true;
  you.vis[spot.i] = Math.max(you.vis[spot.i] ?? 0, 2);
  const prey = unitsOf(g, you.id).filter((u) => u.kind !== "scout").sort((a, b) => hexDist(a.q, a.r, brute.q, brute.r) - hexDist(b.q, b.r, brute.q, brute.r))[0];
  const loot = g.tiles.find((t) => t.ownerId === you.id && !!t.improvement && !t.pillaged);
  const goal = prey ?? loot ?? home;
  orderUnit(g, brute.id, goal.q, goal.r);
  note(g, "A brigand is moving on your lands.", "war", true);
}

export function barbAct(g: Game) {
  for (const camp of g.camps) {
    if (g.turn < 10) continue;
    camp.spawn -= 1;
    if (camp.spawn > 0) continue;
    const near = g.units.filter((u) => u.ownerId === BARB && hexDist(u.q, u.r, camp.q, camp.r) <= 3).length;
    const want = g.turn < 20 ? 1 : 2;
    if (near < want) {
      const spot = unitsAt(g, camp.q, camp.r).length ? neighborsOf(g, camp.q, camp.r).find((t) => t.elev !== "mountain" && t.terrain !== "ocean" && !unitsAt(g, t.q, t.r).length) : at(g, camp.q, camp.r);
      if (spot) {
        const u = spawnUnit(g, BARB, "brute", spot.q, spot.r);
        if (u) u.moves = 0;
      }
    }
    camp.spawn = 8 + ((camp.q * 3 + camp.r * 5 + g.turn) % 5);
  }
  for (const u of g.units.filter((x) => x.ownerId === BARB)) {
    const def = UNITS[u.kind];
    u.moves = def?.moves ?? 2;
    u.marched = false;
    const foe = neighborsOf(g, u.q, u.r)
      .flatMap((n) => unitsAt(g, n.q, n.r))
      .find((o) => o.ownerId !== BARB && isMil(o));
    if (foe) {
      attackUnit(g, u, foe);
      continue;
    }
    const city = neighborsOf(g, u.q, u.r)
      .map((n) => cityAt(g, n.q, n.r))
      .find((c) => c && c.ownerId !== BARB);
    if (city && g.turn >= 24 && (city.hp < 55 || !unitsAt(g, city.q, city.r).some(isMil))) {
      attackCity(g, u, city);
      continue;
    }
    const here = at(g, u.q, u.r);
    if (here?.improvement && !here.pillaged && here.ownerId && here.ownerId !== BARB && u.moves > 0) {
      doPillage(g, u);
      continue;
    }
    let preyQ = 0;
    let preyR = 0;
    let bd = 99;
    for (const c of g.cities) {
      if (c.ownerId === BARB) continue;
      const d = hexDist(u.q, u.r, c.q, c.r);
      if (d < bd && d <= 8) {
        bd = d;
        preyQ = c.q;
        preyR = c.r;
      }
    }
    for (const o of g.units) {
      if (o.ownerId === BARB) continue;
      const guarded = o.kind === "worker" && g.units.some((m) => m.ownerId === o.ownerId && m.id !== o.id && UNITS[m.kind]?.cls !== "civilian" && hexDist(m.q, m.r, o.q, o.r) <= 1);
      const d = hexDist(u.q, u.r, o.q, o.r) - (o.kind === "worker" && !guarded ? 2 : 0);
      if (d < bd && d <= 8) {
        bd = d;
        preyQ = o.q;
        preyR = o.r;
      }
    }
    if (bd < 99) orderUnit(g, u.id, preyQ, preyR);
    else {
      const loot = g.tiles.find((t) => t.improvement && !t.pillaged && t.ownerId && t.ownerId !== BARB && hexDist(u.q, u.r, t.q, t.r) <= 6);
      let best: City | null = null;
      let cityD = 99;
      for (const c of g.cities) {
        if (c.ownerId === BARB) continue;
        const d = hexDist(u.q, u.r, c.q, c.r);
        if (d < cityD && d <= 8) {
          cityD = d;
          best = c;
        }
      }
      if (loot) orderUnit(g, u.id, loot.q, loot.r);
      else if (best) orderUnit(g, u.id, best.q, best.r);
      else {
        const opts = neighborsOf(g, u.q, u.r).filter((t) => t.elev !== "mountain" && t.terrain !== "ocean");
        if (opts.length) {
          const n = opts.length;
          const t = opts[((u.q * 3 + u.r + g.turn) % n + n) % n];
          orderUnit(g, u.id, t.q, t.r);
        }
      }
    }
  }
}
