import { foundCity, orderUnit, startJob } from "../actions";
import { RESOURCES, RULES } from "../data";
import { hexDist, hexKey } from "../hex";
import {
  at,
  canFoundTerrain,
  capitalOf,
  citiesOf,
  cityDistanceOk,
  foundSiteScore,
  gatherMods,
  happiness,
  hasFreshWater,
  hasTech,
  isMil,
  isWater,
  legalJobs,
  luxuryCopies,
  neighborsOf,
  playerBy,
  revealed,
  tileYield,
  unitsOf,
} from "../model";
import type { Game, Player, Tile, Unit, Yields } from "../types";
import type { ThreatMap } from "./types";
import { peopleLevel } from "./people";
import { aiStateOf } from "./strategy";
import { SETTLE_RESERVE, cityLuxuryNeeds, luxuryImprovement, settleContext, siteHappiness, workingLuxury, type SettleContext } from "./settle";
import { tileDanger } from "./threat";

function yieldValue(y: Yields): number {
  return 3 * y.food + 3 * y.prod + 2 * y.gold + 2 * y.sci + 1.5 * y.cul;
}

export function wantsRoad(g: Game, p: Player, t: Tile): boolean {
  const cap = capitalOf(g, p);
  if (!cap) return false;
  for (const c of citiesOf(g, p.id)) {
    if (c.id === cap.id) continue;
    const dTotal = hexDist(cap.q, cap.r, c.q, c.r);
    if (dTotal > 10) continue;
    if (hexDist(cap.q, cap.r, t.q, t.r) + hexDist(t.q, t.r, c.q, c.r) <= dTotal + 1) return true;
  }
  return false;
}

const YIELD_IMPS = new Set(["farm", "mine", "pasture", "camp", "plantation", "quarry", "boats", "post", "lumber", "oilWell", "offshore", "irrigation"]);

/**
 * §2.5 Worker yield-delta scoring (also used by human automateWorker).
 */
export function actWorker(g: Game, p: Player, u: Unit, tm?: ThreatMap) {
  const here = at(g, u.q, u.r);
  if (here?.job?.unitId === u.id) return;

  // If currently standing in danger without escort, retreat toward nearest own city
  const escortedHere = unitsOf(g, p.id).some((m) => isMil(m) && hexDist(m.q, m.r, u.q, u.r) <= 1);
  if (tm && tileDanger(tm, here) > 6 && !escortedHere) {
    const cap = citiesOf(g, p.id).sort((a, b) => hexDist(u.q, u.r, a.q, a.r) - hexDist(u.q, u.r, b.q, b.r))[0];
    if (cap && (cap.q !== u.q || cap.r !== u.r)) {
      orderUnit(g, u.id, cap.q, cap.r);
      return;
    }
  }

  if (!p.isHuman && tm) {
    const lux = luxuryCopies(g, p);
    const workers = unitsOf(g, p.id).filter((w) => w.kind === "worker");
    const claimed = new Set<string>();
    for (const t of g.tiles) {
      if (t.ownerId === p.id && t.job && t.resource && luxuryImprovement(p, t) === t.job.kind) claimed.add(t.resource);
    }
    const recent = citiesOf(g, p.id)
      .filter((c) => g.turn - c.founded <= 15)
      .sort((a, b) => b.founded - a.founded);
    const assignments = new Map<string, Tile>();
    for (const c of recent) {
      for (const t of cityLuxuryNeeds(g, p, c, lux)) {
        if (!t.resource || claimed.has(t.resource)) continue;
        if (tileDanger(tm, t) > 6) continue;
        const job = legalJobs(g, p, t).find((j) => j.id === luxuryImprovement(p, t) && !j.locked);
        if (!job) continue;
        const free = workers
          .filter((w) => !assignments.has(w.id) && !g.tiles.some((x) => x.job?.unitId === w.id))
          .sort((a, b) => hexDist(a.q, a.r, t.q, t.r) - hexDist(b.q, b.r, t.q, t.r));
        const w = free.find((x) => hexDist(x.q, x.r, t.q, t.r) <= 16);
        if (!w) continue;
        assignments.set(w.id, t);
        claimed.add(t.resource);
      }
    }
    const target = assignments.get(u.id);
    if (target) {
      const imp = luxuryImprovement(p, target)!;
      if (target.q === u.q && target.r === u.r) startJob(g, u, imp);
      else orderUnit(g, u.id, target.q, target.r);
      return;
    }
  }

  const mods = gatherMods(g, p);
  const cities = citiesOf(g, p.id);
  const workedKeys = new Set<number>();
  for (const c of cities) {
    for (const k of c.worked) workedKeys.add(k);
  }
  const luxHave = luxuryCopies(g, p);
  const happy = happiness(g, p).total;
  const milUnits = unitsOf(g, p.id).filter(isMil);

  let bestTile: Tile | null = null;
  let bestJob = "";
  let bestScore = 0;

  // Scan radius-8 around worker instead of all g.tiles for O(1) performance on 144x144 maps
  for (let dr = -8; dr <= 8; dr++) {
    for (let dq = -8; dq <= 8; dq++) {
      const d = hexDist(0, 0, dq, dr);
      if (d > 8) continue;
      const t = at(g, u.q + dq, u.r + dr);
      if (!t || t.ownerId !== p.id || t.job) continue;

      // Danger check: skip tiles in war danger unless escorted
      if (tm) {
        const dng = tileDanger(tm, t);
        if (dng > 6) {
          const esc = milUnits.some((m) => hexDist(m.q, m.r, t.q, t.r) <= 1);
          if (!esc) continue;
        }
      }

      const jobs = legalJobs(g, p, t).filter((j) => !j.locked);
      if (!jobs.length) continue;

      const beforeVal = yieldValue(tileYield(g, p, t, mods));
      const tk = hexKey(t.q, t.r);
      const isWorked = workedKeys.has(tk);
      let inRadius = isWorked;
      if (!inRadius) {
        for (const c of cities) {
          if (hexDist(c.q, c.r, t.q, t.r) <= 3) {
            inRadius = true;
            break;
          }
        }
      }
      const res = t.resource && revealed(p, t.resource) ? RESOURCES[t.resource] : null;
      const hasRightResImp = !!res && t.improvement === res.imp && !t.pillaged;

      for (const j of jobs) {
        let score = 0;
        if (j.id === "repair") {
          score = 30 + (res ? 14 : 6) + (isWorked ? 6 : inRadius ? 2 : -4);
        } else if (j.id === "road") {
          if (!wantsRoad(g, p, t)) continue;
          score = 22;
        } else if (j.id === "railroad") {
          if (!wantsRoad(g, p, t)) continue;
          score = 18;
        } else if (YIELD_IMPS.has(j.id)) {
          if (t.improvement === j.id && !t.pillaged) continue;
          if (hasRightResImp) continue; // never overwrite a working resource improvement
          // Simulate tile with this improvement to compute exact yield delta
          const prevImp = t.improvement;
          const prevPil = t.pillaged;
          t.improvement = j.id;
          t.pillaged = false;
          const afterVal = yieldValue(tileYield(g, p, t, mods));
          t.improvement = prevImp;
          t.pillaged = prevPil;
          const delta = afterVal - beforeVal;
          const isResImp = !!res && (res.imp === j.id || res.impAlt === j.id);
          if (delta <= 0 && !isResImp) continue;

          let bonus = 0;
          if (isResImp && res) {
            bonus += 8;
            if (res.kind === "luxury" && (luxHave[res.id] ?? 0) === 0) bonus += happy < 2 || peopleLevel(p) < 40 ? 90 : 25;
            if (res.kind === "strategic") bonus += 20;
          }
          bonus += isWorked ? 6 : inRadius ? 2 : -4;
          if ((happy < 1 || peopleLevel(p) < 40) && (j.id === "farm" || j.id === "irrigation") && !(isResImp && res)) bonus -= 14;
          score = 4 * delta + bonus;
        } else {
          // Skip forts/castles/canals/random chops for general worker automation
          continue;
        }

        score -= 1.5 * d + 0.5 * j.turns;
        if (score > bestScore) {
          bestScore = score;
          bestTile = t;
          bestJob = j.id;
        }
      }
    }
  }

  if (!bestTile || !bestJob) return;
  if (bestTile.q === u.q && bestTile.r === u.r) startJob(g, u, bestJob);
  else orderUnit(g, u.id, bestTile.q, bestTile.r);
}

function canFoundHere(g: Game, u: Unit): boolean {
  const t = at(g, u.q, u.r);
  if (!t) return false;
  return cityDistanceOk(g, t.q, t.r) && canFoundTerrain(t) && foundSiteScore(g, t.q, t.r, playerBy(g, u.ownerId) ?? null) > -100;
}

function scoreSettlerSite(g: Game, p: Player, u: Unit, t: Tile, tm: ThreatMap, luxHave: Record<string, number>, ctx?: SettleContext): number {
  let s = foundSiteScore(g, t.q, t.r, p);
  if (s <= -100) return -999;

  // Happiness brought by the land the new city actually claims: new luxuries minus 3 for the city and 4 starting citizens.
  const projection = ctx ?? settleContext(g, p);
  const site = siteHappiness(g, p, t, projection);
  s += 12 * site.gain;
  let hasFoodRes = false;
  const futureLux = new Set<string>();
  for (let dr = -3; dr <= 3; dr++) {
    for (let dq = -3; dq <= 3; dq++) {
      if (hexDist(0, 0, dq, dr) > 3) continue;
      const n = at(g, t.q + dq, t.r + dr);
      if (!n || !n.resource || !revealed(p, n.resource)) continue;
      const r = RESOURCES[n.resource];
      if (!r) continue;
      if (r.kind === "luxury" && (luxHave[r.id] ?? 0) === 0 && !site.luxuries.includes(r.id) && (!n.ownerId || n.ownerId === p.id) && !workingLuxury(p, n)) futureLux.add(r.id);
      if ((r.food ?? 0) > 0) hasFoodRes = true;
    }
  }
  s += 4 * futureLux.size;
  if (hasFreshWater(g, t)) s += 4;
  if (neighborsOf(g, t.q, t.r).some((n) => n.terrain === "coast")) s += 3;
  if ((t.terrain === "tundra" || t.terrain === "desert") && !hasFoodRes) s -= 8;

  for (const c of g.cities) {
    const cd = hexDist(c.q, c.r, t.q, t.r);
    if (c.ownerId === p.id) {
      if (cd < RULES.settlerGap) return -999;
      if (cd >= 4 && cd <= 6) s += 3;
    } else if (cd < 4) {
      s -= 5;
    }
  }

  s -= 0.6 * hexDist(u.q, u.r, t.q, t.r);
  s -= 3 * tileDanger(tm, t);
  return s;
}

/**
 * §2.5 Settler scoring with M1 fresh water, M2 luxuries/resources, rival spacing, and threat avoidance.
 */
export function actSettler(g: Game, p: Player, u: Unit, tm: ThreatMap) {
  const here = at(g, u.q, u.r);
  if (!here) return;

  // If in danger without escort, fall back toward own city
  const escorted = unitsOf(g, p.id).some((m) => isMil(m) && hexDist(m.q, m.r, u.q, u.r) <= 1);
  if (tileDanger(tm, here) > 6 && !escorted) {
    const safeCity = citiesOf(g, p.id).sort((a, b) => hexDist(u.q, u.r, a.q, a.r) - hexDist(u.q, u.r, b.q, b.r))[0];
    if (safeCity && (safeCity.q !== u.q || safeCity.r !== u.r)) {
      orderUnit(g, u.id, safeCity.q, safeCity.r);
      return;
    }
  }

  const hasCities = citiesOf(g, p.id).length > 0;
  let overdue = false;
  if (hasCities) {
    const st = aiStateOf(p);
    const since: Record<string, number> = {};
    for (const x of unitsOf(g, p.id)) {
      if (x.kind === "settler") since[x.id] = st.settlerSince?.[x.id] ?? g.turn;
    }
    st.settlerSince = since;
    overdue = g.turn - (since[u.id] ?? g.turn) >= 10;
  }

  // Found only where projected happiness after founding leaves the required reserve, and not while People is low.
  const ctx = settleContext(g, p);
  const fits = (t: Tile) => !hasCities || ctx.happy + ctx.pending + siteHappiness(g, p, t, ctx).net >= SETTLE_RESERVE;
  const headHome = () => {
    if (!overdue) return;
    // No join-city action exists. Hold the single Settler near home until there is room again.
    const home = citiesOf(g, p.id).sort((a, b) => hexDist(u.q, u.r, a.q, a.r) - hexDist(u.q, u.r, b.q, b.r))[0];
    if (home && hexDist(u.q, u.r, home.q, home.r) > 3) orderUnit(g, u.id, home.q, home.r);
  };
  const baseRoom = ctx.happy + ctx.pending - RULES.cityUnhappy - RULES.foundingPop * RULES.popUnhappy;
  if (hasCities && (peopleLevel(p) < 40 || (ctx.happy < 0))) {
    headHome();
    return;
  }

  const luxHave = ctx.lux;
  const legalHere = canFoundHere(g, u);
  const hereScore = legalHere ? scoreSettlerSite(g, p, u, here, tm, luxHave, ctx) : -999;

  // Capital founding: found immediately on any legal starting tile so realms never stall without a capital
  if (!hasCities && legalHere && (hereScore >= 6 || g.turn >= 2)) {
    foundCity(g, u);
    return;
  }

  let best: Tile | null = null;
  let bestS = -999;
  for (let dr = -8; dr <= 8; dr++) {
    for (let dq = -8; dq <= 8; dq++) {
      const d = hexDist(0, 0, dq, dr);
      if (d > 8) continue;
      const t = at(g, u.q + dq, u.r + dr);
      if (!t) continue;
      if ((p.vis[t.i] ?? 0) === 0 && d > 2) continue;
      if (!cityDistanceOk(g, t.q, t.r) || !canFoundTerrain(t)) continue;
      if (!fits(t)) continue;
      let s = scoreSettlerSite(g, p, u, t, tm, luxHave, ctx);
      // With little happiness to spare, favor sites that bring happiness.
      if (s > -100 && baseRoom < 0 && siteHappiness(g, p, t, ctx).gain > 0) s += 10;
      if (s > bestS) {
        bestS = s;
        best = t;
      }
    }
  }

  // Take a nearby luxury site promptly; after 10 turns accept a less ideal legal site.
  const hereGain = legalHere ? siteHappiness(g, p, here, ctx).gain : 0;
  if (hasCities && legalHere && fits(here) && hereScore > -100 && tileDanger(tm, here) <= 6) {
    const bestGain = best ? siteHappiness(g, p, best, ctx).gain : 0;
    if (overdue || (hereGain > 0 && hereGain >= bestGain)) {
      foundCity(g, u);
      return;
    }
  }

  if (best && (bestS > 8 || (overdue && bestS > -100))) {
    if (best.q === u.q && best.r === u.r) {
      foundCity(g, u);
      return;
    }
    const before = String(u.q) + "," + String(u.r);
    orderUnit(g, u.id, best.q, best.r);
    const live = g.units.find((x) => x.id === u.id);
    if (live && String(live.q) + "," + String(live.r) === before) {
      if (canFoundHere(g, live) && fits(here) && hereScore >= 10) foundCity(g, live);
      else {
        const target = best;
        const alt = neighborsOf(g, live.q, live.r)
          .filter((t) => !isWater(t) && t.elev !== "mountain" && tileDanger(tm, t) <= 6)
          .sort((a, b) => hexDist(a.q, a.r, target.q, target.r) - hexDist(b.q, b.r, target.q, target.r))[0];
        if (alt) orderUnit(g, live.id, alt.q, alt.r);
      }
    }
  } else if (legalHere && fits(here) && hereScore >= 9) {
    foundCity(g, u);
  } else if (!best) {
    headHome();
  }
}
