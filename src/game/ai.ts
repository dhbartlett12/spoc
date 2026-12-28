import {
  adoptPolicy,
  attackCity,
  attackUnit,
  borrow,
  buyFavor,
  choosePantheon,
  civName,
  declareWar,
  doFortify,
  doPillage,
  buyItem,
  enqueue,
  establishRoute,
  foundCity,
  lineOfSight,
  makePeace,
  orderUnit,
  passable,
  proposeDeal,
  queueReason,
  repay,
  setResearch,
  setMuster,
  setStance,
  setTax,
  setVice,
  spawnUnit,
  startJob,
  tradeSlots,
  type DealSpec,
} from "./actions";
import { marchToWar } from "./events";
import { BUILD_PREFS, BLDG_BY, CIV_BY, PANTHEONS, POLICIES, RESEARCH_PREFS, RESOURCES, RULES, TREES, UNITS } from "./data";
import { settleAi } from "./incorporation";
import { tribeOf } from "./peoples";
import { aiCraft } from "./statecraft";
import { aiFaithStep, aiFolk } from "./faithpath";
import { aiChurchPush } from "./worldchurch";
import { hexDist, hexKey } from "./hex";
import { canExpand, canLegislate } from "./order";
import {
  BARB,
  at,
  canFoundTerrain,
  availableTechs,
  capitalOf,
  citiesOf,
  cityAt,
  cityDistanceOk,
  cityStrength,
  forecast,
  goldCost,
  foundSiteScore,
  hasTech,
  isHostile,
  isMil,
  luxuryCopies,
  neighborsOf,
  note,
  playerBy,
  policyReady,
  power,
  supplyOf,
  treeLockReason,
  unitsAt,
  unitsOf,
  usedSupply,
} from "./model";
import type { City, Game, Player, QueueItem, Tile, Unit } from "./types";

export function aiAct(g: Game, p: Player) {
  if (p.eliminated) return;
  settleAi(g, p);
  thinkResearch(g, p);
  thinkMoney(g, p);
  thinkSpend(g, p);
  thinkFaith(g, p);
  thinkPolicy(g, p);
  thinkCities(g, p);
  thinkTrade(g, p);
  if ((g.turn + p.civId.length) % 8 === 0) {
    thinkDiplo(g, p);
    aiCraft(g, p);
  }
  thinkUnits(g, p);
  settleAi(g, p);
}

function personality(p: Player) {
  return tribeOf(p)?.personality ?? CIV_BY[p.civId]?.personality ?? "mercantile";
}

function thinkResearch(g: Game, p: Player) {
  if (p.research) return;
  const opts = availableTechs(p);
  if (!opts.length) return;
  const prefs = RESEARCH_PREFS[personality(p)];
  opts.sort((a, b) => (prefs.indexOf(a.id) < 0 ? 99 : prefs.indexOf(a.id)) - (prefs.indexOf(b.id) < 0 ? 99 : prefs.indexOf(b.id)));
  setResearch(g, p, opts[0].id);
}

function thinkMoney(g: Game, p: Player) {
  const led = forecast(g, p);
  const pers = personality(p);
  const commons = p.order.factions.find((f) => f.id === "commons")?.mood ?? 0;
  const merchants = p.order.factions.find((f) => f.id === "merchants")?.mood ?? 0;
  const clergy = p.order.factions.find((f) => f.id === "clergy")?.mood ?? 0;
  if (p.inflation > 18 && p.stance !== "hard" && g.turn >= p.stanceLock) setStance(g, p, "hard");
  else if (p.warWith.length && p.gold < 40 && p.inflation < 12 && p.order.legitimacy > 45 && p.stance !== "open" && g.turn >= p.stanceLock) setStance(g, p, "open");
  else if (!p.warWith.length && pers === "mercantile" && p.inflation < 10 && p.gold > 70 && p.stance !== "hard" && g.turn >= p.stanceLock) setStance(g, p, "hard");

  if (commons < -12 && p.tax === "levy" && !p.warWith.length && g.turn >= p.taxLock) setTax(g, p, "assessment");
  else if (p.warWith.length && commons > -5 && p.order.legitimacy > 42 && p.tax !== "levy" && g.turn >= p.taxLock) setTax(g, p, "levy");
  else if (!p.warWith.length && p.order.legitimacy > 55 && commons > 0 && p.tax === "assessment" && pers !== "aggressive" && g.turn >= p.taxLock && g.turn > 10 && led.net >= 10) setTax(g, p, "tithe");
  else if (led.net < 6 && p.tax === "tithe" && g.turn >= p.taxLock) setTax(g, p, "assessment");

  if (canLegislate(p) && g.turn >= p.order.viceLock) {
    if (pers === "pious" && p.order.vice === "indulge") setVice(g, p, "tolerate");
    else if (clergy < -20 && p.order.vice === "indulge") setVice(g, p, "tolerate");
    else if (pers !== "pious" && commons < -15 && p.order.vice === "suppress") setVice(g, p, "tolerate");
    else if (pers === "mercantile" && p.order.vice === "suppress" && p.order.legitimacy > 40) setVice(g, p, "tolerate");
  }
  if (canLegislate(p) && g.turn >= p.order.musterLock) {
    if (p.order.feudal && p.order.muster === "mass") setMuster(g, p, "elite");
    else if (!p.order.feudal && pers === "aggressive" && p.warWith.length && p.order.muster !== "mass") setMuster(g, p, "mass");
    else if (!p.order.feudal && pers === "pious" && !p.warWith.length && p.order.decadence < 20 && p.order.muster !== "elite") setMuster(g, p, "elite");
  }
  if (merchants < -25 && p.gold > 60) buyFavor(g, p, "merchants");

  if (p.warWith.length && p.gold < 35 && p.debt < 60 && hasTech(p, "currency") && p.debt + RULES.bond <= RULES.debtCap) borrow(g, p);
  if (p.gold > 40 && p.debt > 0) repay(g, p);
  if (p.inflation > 30 && p.debt > 0 && p.gold > 90) repay(g, p);
}

function thinkSpend(g: Game, p: Player) {
  const led = forecast(g, p);
  if (p.gold < 240 || p.debt > 40 || led.net < 4) return;
  const commons = p.order.factions.find((f) => f.id === "commons")?.mood ?? 0;
  for (const city of citiesOf(g, p.id)) {
    if (commons < -5) {
      const item: QueueItem = { kind: "bldg", id: "colosseum" };
      if (!queueReason(g, p, city, item) && p.gold - goldCost(g, p, item) >= 180) {
        buyItem(g, p, city, item);
        return;
      }
    }
    const army = unitsOf(g, p.id).filter(isMil).length;
    if (p.warWith.length && p.gold > 220 && army < citiesOf(g, p.id).length + 2) {
      const unit = bestUnit(g, p, city);
      if (unit && !queueReason(g, p, city, unit) && p.gold - goldCost(g, p, unit) >= 160) {
        buyItem(g, p, city, unit);
        return;
      }
    }
    const prefs = led.net < 8 ? ["market", "mint", ...BUILD_PREFS[personality(p)]] : BUILD_PREFS[personality(p)];
    for (const id of prefs) {
      const item: QueueItem = { kind: "bldg", id };
      if (queueReason(g, p, city, item)) continue;
      const maint = BLDG_BY[id]?.maint ?? 0;
      if (maint >= 2 && led.net < maint + 3) continue;
      if (p.gold - goldCost(g, p, item) < 180) continue;
      buyItem(g, p, city, item);
      return;
    }
  }
}

function thinkFaith(g: Game, p: Player) {
  const pious = personality(p) === "pious" || personality(p) === "scholarly";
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
  for (const t of g.tiles) {
    if (hexDist(cap.q, cap.r, t.q, t.r) > 2) continue;
    if (t.elev === "hill") hills += 1;
    if (t.riverEdges) rivers += 1;
    if (t.feature === "jungle" || t.feature === "forest") jungle += 1;
    if (t.resource === "wheat" || t.resource === "bananas") wheat += 1;
    if (t.resource === "deer" || t.resource === "ivory" || t.resource === "furs") camp += 1;
    if (t.resource === "horses" || t.resource === "cattle" || t.resource === "sheep") pasture += 1;
    if (["wine", "cotton", "spices", "silk", "dyes", "incense"].includes(t.resource ?? "")) plant += 1;
  }
  let id = "hearth";
  if (personality(p) === "scholarly") id = "messenger";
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

function thinkPolicy(g: Game, p: Player) {
  if (!policyReady(p)) return;
  const choice = pickPolicy(g, p);
  if (choice) adoptPolicy(g, p, choice);
}

function pickPolicy(g: Game, p: Player): string | null {
  const pers = personality(p);
  const allTrees = TREES.map((t) => t.id).filter((t) => !treeLockReason(g, p, t));
  const want = pers === "aggressive" ? "command" : pers === "pious" ? (allTrees.includes("piety") ? "piety" : "tradition") : pers === "mercantile" ? (allTrees.includes("commerce") ? "commerce" : "liberty") : (allTrees.includes("rationalism") ? "rationalism" : "liberty");
  const opened = allTrees.filter((t) => p.policies.includes(t));
  for (const tree of opened) {
    const branch = POLICIES.find((x) => x.tree === tree && !x.opener && !x.finisher && !p.policies.includes(x.id));
    if (branch) return branch.id;
  }
  if (allTrees.includes(want) && !p.policies.includes(want)) return want;
  for (const t of allTrees) if (!p.policies.includes(t)) return t;
  return null;
}

function thinkCities(g: Game, p: Player) {
  for (const city of citiesOf(g, p.id)) {
    const danger = p.warWith.length > 0 || enemyNear(g, p, city, 4);
    const head = city.queue[0];
    if (head && danger && (head.id === "settler" || (head.kind === "bldg" && BLDG_BY[head.id]?.wonder))) {
      const unit = bestUnit(g, p, city);
      if (unit) city.queue[0] = unit;
      continue;
    }
    if (city.queue.length) continue;
    const item = desired(g, p, city, danger);
    if (item && item.kind === "bldg") {
      const led = forecast(g, p);
      const maint = BLDG_BY[item.id]?.maint ?? 0;
      if (led.net < 8 && maint > 0 && item.id !== "granary" && item.id !== "walls" && item.id !== "market" && item.id !== "mint") continue;
      if (maint >= 2 && led.net < maint + 4) continue;
    }
    if (item && !queueReason(g, p, city, item)) enqueue(g, p, city, item);
  }
}

function desired(g: Game, p: Player, city: City, danger: boolean): QueueItem | null {
  const cities = citiesOf(g, p.id);
  const have = (id: string) =>
    unitsOf(g, p.id).filter((u) => u.kind === id).length + cities.reduce((n, c) => n + c.queue.filter((q) => q.id === id).length, 0);
  const military = unitsOf(g, p.id).filter(isMil).length;
  const target = personality(p) === "aggressive" ? 4 : 3;
  const atWar = p.warWith.length > 0;
  const pressed = enemyNear(g, p, city, 3);
  if ((atWar || pressed) && military < cities.length * 2 + 1) return bestUnit(g, p, city);
  if (personality(p) === "aggressive" && military < 3 && g.turn < 22) return bestUnit(g, p, city);
  if (have("worker") < cities.length) return { kind: "unit", id: "worker" };
  if (have("scout") < 1 && (g.turn < 40 || p.met.length < 3)) return { kind: "unit", id: "scout" };
  if (canExpand(p) && cities.length < target && city.pop >= 2 && have("settler") < 1 && !atWar) return { kind: "unit", id: "settler" };
  if (city.capital && city.pop >= 3 && !danger && forecast(g, p).net >= 5 && !cities.some((c) => c.queue.some((q) => BLDG_BY[q.id]?.wonder))) {
    for (const id of ["pyramids", "stonehenge", "greatLibrary", "hangingGardens", "oracle", "colossus", "greatWall", "greatLighthouse", "artemis", "concord"]) {
      const item: QueueItem = { kind: "bldg", id };
      if (!queueReason(g, p, city, item)) {
        if (!p.isHuman) note(g, `${civName(p)} has begun ${BLDG_BY[id]?.name ?? id}.`, "info", true);
        return item;
      }
    }
  }
  if (hasTech(p, "continuityThesis") && city.capital && !danger && personality(p) === "scholarly") {
    const item: QueueItem = { kind: "project", id: "continuityEngine" };
    if (!queueReason(g, p, city, item)) return item;
  }
  for (const id of BUILD_PREFS[personality(p)]) {
    const def = BLDG_BY[id];
    if (!def || def.wonder) continue;
    const item: QueueItem = { kind: "bldg", id };
    if (!queueReason(g, p, city, item)) return item;
  }
  if (military < cities.length * 2) return bestUnit(g, p, city);
  return null;
}

function bestUnit(g: Game, p: Player, city: City): QueueItem | null {
  const order =
    personality(p) === "aggressive"
      ? ["infantry", "greatWarInfantry", "artillery", "cavalry", "rifleman", "gatlingGun", "lancer", "cannon", "musketeer", "longswordsman", "knight", "trebuchet", "crossbowman", "pikeman", "swordsman", "horseman", "compositeBowman", "spearman", "catapult", "archer", "warrior"]
      : ["infantry", "artillery", "greatWarInfantry", "gatlingGun", "rifleman", "cavalry", "cannon", "musketeer", "crossbowman", "pikeman", "longswordsman", "knight", "trebuchet", "compositeBowman", "swordsman", "spearman", "catapult", "horseman", "archer", "warrior"];
  for (const id of order) {
    const item: QueueItem = { kind: "unit", id };
    if (queueReason(g, p, city, item)) continue;
    const need = UNITS[id]?.need;
    if (need) {
      const queued = citiesOf(g, p.id).reduce((n, c) => n + c.queue.filter((q) => UNITS[q.id]?.need === need).length, 0);
      if (usedSupply(g, p, need) + queued >= supplyOf(g, p, need)) continue;
    }
    return item;
  }
  return { kind: "unit", id: "warrior" };
}

function enemyNear(g: Game, p: Player, city: City, range: number): boolean {
  return g.units.some((u) => u.ownerId !== p.id && isMil(u) && isHostile(g, p.id, u.ownerId) && hexDist(city.q, city.r, u.q, u.r) <= range && (p.vis[at(g, u.q, u.r)?.i ?? -1] ?? 0) === 2);
}

function thinkTrade(g: Game, p: Player) {
  const slots = tradeSlots(g, p);
  const have = g.routes.filter((r) => r.ownerId === p.id && r.left > 0).length;
  if (have >= slots) return;
  const from = capitalOf(g, p) ?? citiesOf(g, p.id)[0];
  if (!from) return;
  const internal = citiesOf(g, p.id).find((c) => c.id !== from.id);
  if (internal && p.order.unrest < 55) {
    establishRoute(g, p, from.id, internal.id, "food");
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

function thinkDiplo(g: Game, p: Player) {
  for (const other of g.players) {
    if (other.id === p.id || other.eliminated || !p.met.includes(other.id)) continue;
    if ((p.truceUntil[other.id] ?? 0) > g.turn) continue;
    const ratio = power(g, p) / Math.max(8, power(g, other));
    const border = minCityDist(g, p, other);
    if (!p.warWith.includes(other.id)) {
    const angry =
      (p.opinion[other.id] ?? 0) < -18 ||
      (personality(p) === "aggressive" && border <= 16 && ratio > 1.02 && g.turn > 16) ||
      (border <= 8 && ratio > 1.35 && g.turn > 50 && personality(p) !== "scholarly") ||
      (personality(p) === "mercantile" && border <= 6 && (p.opinion[other.id] ?? 0) < -8);
    const army = unitsOf(g, p.id).filter(isMil).length;
    if (angry && p.gold >= 90 && forecast(g, p).net >= 2 && army >= 3 && citiesOf(g, p.id).length >= 1 && personality(p) !== "scholarly" && personality(p) !== "pious") {
        if (g.turn < 30) {
          sendDemand(g, p, other);
          continue;
        }
        const demand = (g.demands ?? []).find((d) => d.fromId === p.id && d.toId === other.id);
        if (!demand) {
          sendDemand(g, p, other);
          continue;
        }
        if (demand.state === "paid" || demand.state === "refused") {
          if (g.turn < (demand.turn ?? 0) + 12) continue;
          sendDemand(g, p, other);
          continue;
        }
        if (demand.state === "open") {
          if (g.offers.some((o) => o.fromId === p.id && o.toId === other.id)) continue;
          demand.state = "refused";
        }
        if (demand.state !== "refused") continue;
        declareWar(g, p, other);
        marchToWar(g, p, other);
        continue;
      }
      offerGoods(g, p, other);
    } else if (((p.warTurns[other.id] ?? 0) > 6 && ratio < 0.8) || ((p.warTurns[other.id] ?? 0) > 14 && (p.gold < 120 || forecast(g, p).net < 4))) {
      const spec: DealSpec = { goldGive: ratio < 0.65 ? 40 : 0, goldAsk: 0, luxGive: null, luxGet: null, peace: true, borders: false };
      if (other.isHuman) pushOffer(g, p, other, spec, `${civName(p)} asks for peace.`);
      else proposeDeal(g, p, other, spec);
    }
  }
}

function offerGoods(g: Game, p: Player, other: Player) {
  const mine = Object.entries(luxuryCopies(g, p)).find(([, n]) => n > 1)?.[0] ?? null;
  const theirs = Object.entries(luxuryCopies(g, other)).find(([id, n]) => n > 0 && (luxuryCopies(g, p)[id] ?? 0) <= 0)?.[0];
  if (mine && theirs && (luxuryCopies(g, other)[theirs] ?? 0) > 0) {
    const spec: DealSpec = { goldGive: 0, goldAsk: 0, luxGive: mine, luxGet: theirs, peace: false, borders: personality(p) === "mercantile" };
    if ((luxuryCopies(g, other)[mine] ?? 0) > 0) return;
    if (other.isHuman) pushOffer(g, p, other, spec, `${civName(p)} offers ${RESOURCES[mine]?.name} for ${RESOURCES[theirs]?.name}.`);
    else proposeDeal(g, p, other, spec);
    return;
  }
  if (mine && (luxuryCopies(g, other)[mine] ?? 0) <= 0 && other.gold > 80) {
    const spec: DealSpec = { goldGive: 0, goldAsk: 70, luxGive: mine, luxGet: null, peace: false, borders: false };
    if (other.isHuman) pushOffer(g, p, other, spec, `${civName(p)} will sell ${RESOURCES[mine]?.name} for 70 gold.`);
    else proposeDeal(g, p, other, spec);
  }
}

function sendDemand(g: Game, from: Player, to: Player) {
  g.demands ??= [];
  const prior = g.demands.find((d) => d.fromId === from.id && d.toId === to.id);
  if (prior?.state === "open") return;
  if (prior && (prior.state === "refused" || prior.state === "paid") && g.turn < (prior.turn ?? 0) + 12) return;
  if (prior) {
    prior.state = "open";
    prior.turn = g.turn;
  } else g.demands.push({ fromId: from.id, toId: to.id, gold: 30, state: "open", turn: g.turn });
  pushOffer(g, from, to, { goldGive: 0, goldAsk: 30, luxGive: null, luxGet: null, peace: false, borders: false }, `${civName(from)} demand 30 gold.`);
}

function pushOffer(g: Game, from: Player, to: Player, spec: DealSpec, text: string) {
  if (g.offers.some((o) => o.fromId === from.id && o.toId === to.id)) return;
  g.offers.push({
    id: `off${g.nextId++}`,
    fromId: from.id,
    toId: to.id,
    ...spec,
    text,
    expires: g.turn + 5,
  });
  if (to.isHuman) note(g, text, "gold", true);
}

function minCityDist(g: Game, a: Player, b: Player): number {
  let best = 99;
  for (const c of citiesOf(g, a.id)) for (const d of citiesOf(g, b.id)) best = Math.min(best, hexDist(c.q, c.r, d.q, d.r));
  return best;
}

function thinkUnits(g: Game, p: Player) {
  const stuck = new Set<string>();
  for (let pass = 0; pass < 8; pass++) {
    let moved = false;
    for (const u of [...unitsOf(g, p.id)]) {
      if (stuck.has(u.id) || u.moves <= 0 || !g.units.includes(u)) continue;
      const before = u.moves;
      const aliveBefore = true;
      if (u.kind === "settler") actSettler(g, p, u);
      else if (u.kind === "worker") actWorker(g, p, u);
      else if (isMil(u)) actMil(g, p, u);
      const still = g.units.find((x) => x.id === u.id);
      if (!still || still.moves < before || !aliveBefore) moved = true;
      else stuck.add(u.id);
    }
    if (!moved) break;
  }
}

function actSettler(g: Game, p: Player, u: Unit) {
  const tile = at(g, u.q, u.r);
  if (!tile) return;
  const legalHere = canFound(g, u);
  const here = foundSiteScore(g, u.q, u.r, p);
  if (legalHere && here >= 13) {
    foundCity(g, u);
    return;
  }
  let best: Tile | null = null;
  let bestS = -999;
  for (const t of g.tiles) {
    const d = hexDist(u.q, u.r, t.q, t.r);
    if (d > 8) continue;
    if ((p.vis[t.i] ?? 0) === 0 && d > 2) continue;
    if (!cityDistanceOk(g, t.q, t.r)) continue;
    if (["ocean", "coast", "lake", "snow"].includes(t.terrain) || t.elev === "mountain") continue;
    let s = foundSiteScore(g, t.q, t.r, p) - d * 0.4;
    for (const c of citiesOf(g, p.id)) {
      const cd = hexDist(c.q, c.r, t.q, t.r);
      if (cd < RULES.settlerGap) s = -999;
      else if (cd >= 4 && cd <= 7) s += 3;
    }
    if (s > bestS) {
      bestS = s;
      best = t;
    }
  }
  if (best && bestS > 8) {
    if (best.q === u.q && best.r === u.r) foundCity(g, u);
    else {
      const before = `${u.q},${u.r}`;
      orderUnit(g, u.id, best.q, best.r);
      const live = g.units.find((x) => x.id === u.id);
      if (live && `${live.q},${live.r}` === before) {
        live.stuck = (live.stuck ?? 0) + 1;
        live.stuck = 0;
        if (canFound(g, live) && here >= 10) foundCity(g, live);
        else {
          const alt = neighborsOf(g, live.q, live.r)
            .filter((t) => canFoundTerrain(t) && cityDistanceOk(g, t.q, t.r))
            .sort((a, b) => hexDist(a.q, a.r, best!.q, best!.r) - hexDist(b.q, b.r, best!.q, best!.r))[0];
          if (alt) orderUnit(g, live.id, alt.q, alt.r);
        }
      } else if (live) live.stuck = 0;
    }
  } else if (legalHere && here >= 10) foundCity(g, u);
}

function canFound(g: Game, u: Unit): boolean {
  const t = at(g, u.q, u.r);
  if (!t) return false;
  return cityDistanceOk(g, t.q, t.r) && foundSiteScore(g, t.q, t.r, playerBy(g, u.ownerId) ?? null) > -100 && t.elev !== "mountain" && !["ocean", "coast", "lake", "snow"].includes(t.terrain);
}

export function automateWorker(g: Game, p: Player, u: Unit) {
  actWorker(g, p, u);
}

function actWorker(g: Game, p: Player, u: Unit) {
  const tile = at(g, u.q, u.r);
  if (tile?.job?.unitId === u.id) return;
  let best: Tile | null = null;
  let bestS = 0;
  let bestJob = "";
  for (const t of g.tiles) {
    if (t.ownerId !== p.id || t.job) continue;
    const d = hexDist(u.q, u.r, t.q, t.r);
    if (d > 8) continue;
    let s = 0;
    let job = "";
    if (t.pillaged && t.improvement) {
      s = 100;
      job = "repair";
    } else if (t.resource && RESOURCES[t.resource] && t.improvement !== RESOURCES[t.resource].imp && (p.vis[t.i] ?? 0) > 0) {
      const res = RESOURCES[t.resource];
      if (res.kind === "strategic") s = 90;
      else if (res.kind === "luxury") s = 78;
      else s = 55;
      job = res.imp;
    } else if (!t.road && hasTech(p, "wheel") && wantsRoad(g, p, t)) {
      s = 64;
      job = "road";
    } else if (t.elev === "hill" && !t.improvement && hasTech(p, "mining")) {
      s = 36;
      job = "mine";
    } else if (t.elev === "flat" && !t.improvement && (t.feature === "none" || t.feature === "floodplains") && hasTech(p, "agriculture")) {
      s = 30;
      job = "farm";
    }
    s -= d;
    if (job && s > bestS) {
      bestS = s;
      best = t;
      bestJob = job;
    }
  }
  if (!best) return;
  if (best.q === u.q && best.r === u.r) startJob(g, u, bestJob);
  else orderUnit(g, u.id, best.q, best.r);
}

function wantsRoad(g: Game, p: Player, tile: Tile): boolean {
  const cap = capitalOf(g, p);
  if (!cap) return false;
  return citiesOf(g, p.id).some((c) => c.id !== cap.id && hexDist(tile.q, tile.r, c.q, c.r) <= 2 && hexDist(tile.q, tile.r, cap.q, cap.r) < hexDist(c.q, c.r, cap.q, cap.r));
}

function actMil(g: Game, p: Player, u: Unit) {
  const tile = at(g, u.q, u.r);
  if (!tile) return;
  if (p.warWith.length) {
    const enemy = visibleEnemies(g, p).sort((a, b) => a.hp - b.hp)[0];
    const city = nearestEnemyCity(g, p, u);
    const def = UNITS[u.kind];
    const ranged = !!def && def.ranged > 0 && (def.cls === "ranged" || def.cls === "siege");
    if (ranged && enemy && hexDist(u.q, u.r, enemy.q, enemy.r) <= (def?.range ?? 0) && lineOfSight(g, u.q, u.r, enemy.q, enemy.r)) {
      attackUnit(g, u, enemy);
      return;
    }
    if (ranged && city && hexDist(u.q, u.r, city.q, city.r) <= (def?.range ?? 0) && lineOfSight(g, u.q, u.r, city.q, city.r)) {
      attackCity(g, u, city);
      return;
    }
    if (u.hp < 28) {
      const home = nearestOwnCity(g, p, u);
      if (home && !(home.q === u.q && home.r === u.r)) orderUnit(g, u.id, home.q, home.r);
      else doFortify(u);
      return;
    }
    if (!ranged && city && hexDist(u.q, u.r, city.q, city.r) === 1) {
      const cs = cityStrength(g, city);
      const friends = neighborsOf(g, city.q, city.r).some((n) => unitsAt(g, n.q, n.r).some((o) => o.id !== u.id && o.ownerId === p.id && isMil(o)));
      if ((def?.str ?? 0) + 4 >= cs || city.hp < 48 || friends) attackCity(g, u, city);
      else doFortify(u);
      return;
    }
    if (!ranged && enemy && hexDist(u.q, u.r, enemy.q, enemy.r) === 1) {
      attackUnit(g, u, enemy);
      return;
    }
    const goal = city ?? (enemy ? at(g, enemy.q, enemy.r) : null);
    if (goal) orderUnit(g, u.id, goal.q, goal.r);
    return;
  }
  if (u.kind === "scout") {
    const you = g.players.find((o) => o.isHuman);
    if (you && g.turn <= 22 && !p.met.includes(you.id) && nearestRival(g, you)?.id === p.id) {
      const home = citiesOf(g, you.id)[0] ?? unitsOf(g, you.id)[0];
      if (home) {
        orderUnit(g, u.id, home.q, home.r);
        return;
      }
    }
    const fog = nearestFog(g, p, u);
    if (fog) {
      orderUnit(g, u.id, fog.q, fog.r);
      return;
    }
  }
  const camp = nearestCamp(g, p, u);
  if (camp && u.hp > 45) {
    orderUnit(g, u.id, camp.q, camp.r);
    return;
  }
  const bare = citiesOf(g, p.id).find((c) => !unitsAt(g, c.q, c.r).some((x) => x.ownerId === p.id && isMil(x)));
  if (bare && unitsOf(g, p.id).filter(isMil).length > citiesOf(g, p.id).length) {
    orderUnit(g, u.id, bare.q, bare.r);
    return;
  }
  const fog = nearestFog(g, p, u);
  const mils = unitsOf(g, p.id).filter(isMil);
  const explorer = mils.length <= 2 || mils.findIndex((m) => m.id === u.id) % 2 === 0 || p.met.length < 3;
  if (fog && explorer) {
    orderUnit(g, u.id, fog.q, fog.r);
    return;
  }
  if (tile.ownerId === p.id) doFortify(u);
  else {
    const home = nearestOwnCity(g, p, u);
    if (home) orderUnit(g, u.id, home.q, home.r);
  }
}

function visibleEnemies(g: Game, p: Player): Unit[] {
  return g.units.filter((u) => u.ownerId !== p.id && isMil(u) && isHostile(g, p.id, u.ownerId) && (p.vis[at(g, u.q, u.r)?.i ?? -1] ?? 0) === 2);
}

function nearestEnemyCity(g: Game, p: Player, u: Unit): City | null {
  let best: City | null = null;
  let bd = 99;
  for (const c of g.cities) {
    if (!isHostile(g, p.id, c.ownerId)) continue;
    const t = at(g, c.q, c.r);
    if (!t || (p.vis[t.i] ?? 0) < 1) continue;
    const d = hexDist(u.q, u.r, c.q, c.r);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}

function nearestOwnCity(g: Game, p: Player, u: Unit): City | null {
  let best: City | null = null;
  let bd = 99;
  for (const c of citiesOf(g, p.id)) {
    const d = hexDist(u.q, u.r, c.q, c.r);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}

function nearestRival(g: Game, you: Player): Player | null {
  const home = citiesOf(g, you.id)[0] ?? unitsOf(g, you.id)[0];
  if (!home) return null;
  let best: Player | null = null;
  let bestD = 999;
  for (const o of g.players) {
    if (o.id === you.id || o.eliminated || o.id === BARB) continue;
    const spot = citiesOf(g, o.id)[0] ?? unitsOf(g, o.id)[0];
    if (!spot) continue;
    const d = hexDist(home.q, home.r, spot.q, spot.r);
    if (d < bestD) {
      bestD = d;
      best = o;
    }
  }
  return best;
}

function nearestCamp(g: Game, p: Player, u: Unit): { q: number; r: number } | null {
  let best: { q: number; r: number } | null = null;
  let bd = 99;
  for (const c of g.camps) {
    const t = at(g, c.q, c.r);
    if (!t || (p.vis[t.i] ?? 0) < 1) continue;
    const d = hexDist(u.q, u.r, c.q, c.r);
    if (d < bd && d <= 8) {
      bd = d;
      best = c;
    }
  }
  return best;
}

function nearestFog(g: Game, p: Player, u: Unit): Tile | null {
  const start = at(g, u.q, u.r);
  if (!start) return null;
  const queue: Tile[] = [start];
  const seen = new Set<number>([start.i]);
  while (queue.length) {
    const t = queue.shift()!;
    if ((p.vis[t.i] ?? 0) === 0 && passable(g, u, t)) return t;
    for (const n of neighborsOf(g, t.q, t.r)) {
      if (seen.has(n.i) || !passable(g, u, n)) continue;
      seen.add(n.i);
      queue.push(n);
    }
  }
  return null;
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
