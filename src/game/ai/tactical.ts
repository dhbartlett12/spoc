import {
  attackCity,
  attackUnit,
  availablePromotions,
  combatBreakdown,
  combatPower,
  doFortify,
  doPillage,
  flankingCount,
  harmMean,
  isRoughTile,
  lineOfSight,
  orderUnit,
  promoteUnit,
  reachMap,
  unitRange,
  upgradeUnit,
} from "../actions";
import { UNITS } from "../data";
import { hexDist, hexKey } from "../hex";
import {
  at,
  citiesOf,
  cityAt,
  cityStrength,
  forecast,
  isHostile,
  isMil,
  isWater,
  neighborsOf,
  unitsAt,
  unitsOf,
  upgradeReason,
} from "../model";
import type { City, Game, Player, Tile, Unit } from "../types";
import type { OpKind, ThreatMap } from "./types";
import { tileDanger } from "./threat";

export interface UnitOrder {
  q: number;
  r: number;
  kind: OpKind | "EXPLORE" | "GARRISON";
  hold?: boolean;
}

function isRangedUnit(u: Unit): boolean {
  const d = UNITS[u.kind];
  return !!d && d.ranged > 0 && unitRange(u) > 0;
}

function isSiegeUnit(u: Unit): boolean {
  return UNITS[u.kind]?.cls === "siege";
}

function isNavalUnit(u: Unit): boolean {
  return UNITS[u.kind]?.cls === "naval";
}

function targetUnitValue(u: Unit): number {
  const d = UNITS[u.kind];
  if (!d) return 1.0;
  if (u.kind === "settler" || u.kind === "worker") return 1.5;
  if (d.cls === "siege") return 1.3;
  if (d.ranged > 0 && d.range > 0) return 1.2;
  if (d.cls === "mounted") return 1.1;
  return 1.0;
}

function expectedUnitCombat(g: Game, att: Unit, def: Unit): { dealt: number; taken: number; ranged: boolean } {
  const ranged = isRangedUnit(att);
  const defTile = at(g, def.q, def.r);
  if (!defTile) return { dealt: 0, taken: 0, ranged };
  if (ranged) {
    const as = combatBreakdown(g, att, { mode: "ranged", defending: false, target: def, targetTile: defTile, otherOwnerId: def.ownerId }).final;
    const ds = combatBreakdown(g, def, { mode: "melee", defending: true, target: att, vsRanged: true, otherOwnerId: att.ownerId }).final;
    const dealt = harmMean(as, ds);
    const d = hexDist(att.q, att.r, def.q, def.r);
    const dd = UNITS[def.kind];
    const taken = d === 1 && dealt < def.hp && dd && dd.str > 0
      ? Math.max(4, Math.round(harmMean(ds, Math.max(1, combatPower(g, att, "melee", true))) * 0.5))
      : 0;
    return { dealt, taken, ranged: true };
  }
  const as = combatBreakdown(g, att, { mode: "melee", defending: false, target: def, targetTile: defTile, otherOwnerId: def.ownerId }).final;
  const ds = combatBreakdown(g, def, { mode: "melee", defending: true, target: att, otherOwnerId: att.ownerId }).final;
  const dealt = harmMean(as, ds);
  const taken = dealt >= def.hp ? Math.round(harmMean(ds, as) * 0.4) : harmMean(ds, as);
  return { dealt, taken, ranged: false };
}

function expectedCityCombat(g: Game, att: Unit, city: City): { dealt: number; taken: number; ranged: boolean } {
  const ranged = isRangedUnit(att);
  const cTile = at(g, city.q, city.r);
  if (!cTile) return { dealt: 0, taken: 0, ranged };
  const cs = cityStrength(g, city);
  if (ranged) {
    const as = combatBreakdown(g, att, { mode: "ranged", defending: false, targetTile: cTile, vsCity: true, otherOwnerId: city.ownerId }).final;
    const dealt = harmMean(as, cs);
    const d = hexDist(att.q, att.r, city.q, city.r);
    const taken = d === 1 ? Math.max(4, Math.round(harmMean(cs * 0.75, Math.max(1, combatPower(g, att, "melee", true))))) : 0;
    return { dealt, taken, ranged: true };
  }
  const as = combatBreakdown(g, att, { mode: "melee", defending: false, targetTile: cTile, vsCity: true, otherOwnerId: city.ownerId }).final;
  const dealt = harmMean(as, cs);
  const taken = harmMean(cs, as);
  return { dealt, taken, ranged: false };
}

/** Pick promotions and upgrades for AI military units before tactical movement. */
export function promoteAndUpgradeUnits(g: Game, p: Player, tm: ThreatMap) {
  let led: ReturnType<typeof forecast> | null = null;
  const atWar = p.warWith.length > 0;
  for (const u of unitsOf(g, p.id)) {
    if (!isMil(u)) continue;
    // Promotions (free)
    if (u.promoReady) {
      const avail = availablePromotions(u);
      if (avail.length) {
        const ranged = isRangedUnit(u);
        const pref = ranged
          ? ["logistics", "range", "accuracy1", "accuracy2", "barrage1", "barrage2", "cover1", "accuracy3", "barrage3"]
          : ["march", "blitz", "drill1", "shock1", "cover1", "drill2", "shock2", "medic", "formation", "drill3", "shock3"];
        const pick = pref.map((id) => avail.find((a) => a.id === id)).find(Boolean) ?? avail[0];
        if (pick) promoteUnit(g, u, pick.id);
      }
    }
    // Upgrades when safe and gold allows
    if (u.moves >= 1 && p.gold >= 90 && p.debt <= 20 && (atWar || (led ?? (led = forecast(g, p))).net >= 2)) {
      const here = at(g, u.q, u.r);
      if (here && here.ownerId === p.id && tileDanger(tm, here) < 12 && !upgradeReason(g, p, u)) {
        upgradeUnit(g, u);
      }
    }
  }
}

interface CandidateAttack {
  att: Unit;
  targetUnit?: Unit;
  targetCity?: City;
  dealt: number;
  taken: number;
  kill: boolean;
  ranged: boolean;
  score: number;
}

function canReachToAttack(g: Game, u: Unit, tq: number, tr: number): boolean {
  if (u.moves < 1) return false;
  const d = hexDist(u.q, u.r, tq, tr);
  if (isRangedUnit(u)) {
    return d <= unitRange(u) && lineOfSight(g, u.q, u.r, tq, tr);
  }
  return d === 1;
}

function reachableTiles(g: Game, u: Unit): Tile[] {
  const out: Tile[] = [];
  const cur = at(g, u.q, u.r);
  if (cur) out.push(cur);
  if (u.moves <= 0) return out;
  const reach = reachMap(g, u);
  const rad = Math.min(4, Math.ceil(u.moves));
  for (let dr = -rad; dr <= rad; dr++) {
    for (let dq = -rad; dq <= rad; dq++) {
      if (dq === 0 && dr === 0) continue;
      if (hexDist(0, 0, dq, dr) > rad) continue;
      const t = at(g, u.q + dq, u.r + dr);
      if (t && reach.end.has(hexKey(t.q, t.r))) out.push(t);
    }
  }
  return out;
}

function shouldRetreat(g: Game, tm: ThreatMap, u: Unit): boolean {
  const here = at(g, u.q, u.r);
  if (!here) return false;
  const ownCity = cityAt(g, u.q, u.r);
  if (ownCity && ownCity.ownerId === u.ownerId) return false; // already healing at +16 in own city
  const d = tileDanger(tm, here);
  if (u.hp < 30) return true;
  if (u.hp < 45) {
    const str = combatPower(g, u, "melee", true);
    const enemyClose = tm.hostileUnits.some((e) => hexDist(u.q, u.r, e.q, e.r) <= 3);
    if (d > str * 0.35 || enemyClose) return true;
  }
  return false;
}

function retreatUnit(g: Game, p: Player, tm: ThreatMap, u: Unit): boolean {
  if (u.moves <= 0) return false;
  const cities = citiesOf(g, p.id);
  const tiles = reachableTiles(g, u);
  const cur = at(g, u.q, u.r);
  const curDanger = tileDanger(tm, cur);

  let best: Tile | null = null;
  let bestScore = -1e9;
  for (const t of tiles) {
    const d = tileDanger(tm, t);
    let score = -6 * d;
    const c = cityAt(g, t.q, t.r);
    if (c && c.ownerId === p.id) score += 45; // heal +16 in city
    else if (t.ownerId === p.id) score += 16; // heal +10 in own territory
    if (isRoughTile(t)) score += 6;
    // Prefer moving toward nearest own city
    if (cities.length) {
      let minCd = 99;
      for (const oc of cities) minCd = Math.min(minCd, hexDist(t.q, t.r, oc.q, oc.r));
      score -= 2.5 * minCd;
    }
    // Prefer moving away from nearest hostile
    let minEd = 99;
    for (const e of tm.hostileUnits) minEd = Math.min(minEd, hexDist(t.q, t.r, e.q, e.r));
    score += Math.min(6, minEd) * 8;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  if (best && (best.q !== u.q || best.r !== u.r)) {
    orderUnit(g, u.id, best.q, best.r);
    return true;
  }
  if (curDanger <= 4 && u.moves > 0) {
    doFortify(u);
    return true;
  }
  return false;
}

/**
 * §2.3 Tactical layer.
 * Phases: A (lethal & focus fire, ranged before melee) -> E (city capture) ->
 * D (wounded retreat) -> B (ranged/siege positioning + move-then-shoot) ->
 * C (melee screen, flanking, fortify, advance toward operation target).
 */
export function runTactical(g: Game, p: Player, tm: ThreatMap, orders: Map<string, UnitOrder>) {
  promoteAndUpgradeUnits(g, p, tm);

  const retreated = new Set<string>();

  // Phase A: lethal and high-value attacks (focus fire, ranged before melee)
  const visEnemies = g.units.filter((o) => {
    if (!isHostile(g, p.id, o.ownerId)) return false;
    const ot = at(g, o.q, o.r);
    return !!ot && (p.vis[ot.i] ?? 0) > 0;
  });
  const visEnemyCities = g.cities.filter((c) => {
    if (!isHostile(g, p.id, c.ownerId)) return false;
    const ct = at(g, c.q, c.r);
    return !!ct && (p.vis[ct.i] ?? 0) > 0;
  });

  const runAttackPass = (maxAttacks: number) => {
    if (!visEnemies.length && !visEnemyCities.length) return;
    for (let iter = 0; iter < maxAttacks; iter++) {
      const myMil = unitsOf(g, p.id).filter((u) => isMil(u) && u.moves >= 1 && !retreated.has(u.id));
      if (!myMil.length) break;
      const enemies = visEnemies.filter((e) => e.hp > 0 && g.units.includes(e));
      const enemyCities = visEnemyCities.filter((c) => isHostile(g, p.id, c.ownerId));
      if (!enemies.length && !enemyCities.length) break;

      // Precompute combined potential damage per enemy unit for focus-fire coordination
      const potentialDmg = new Map<string, number>();
      const rawCands: CandidateAttack[] = [];

      for (const u of myMil) {
        const wounded = shouldRetreat(g, tm, u);
        for (const e of enemies) {
          if (!canReachToAttack(g, u, e.q, e.r)) continue;
          const { dealt, taken, ranged } = expectedUnitCombat(g, u, e);
          const kill = dealt >= e.hp;
          // Wounded units only take safe lethal ranged shots
          if (wounded && !(ranged && kill && taken === 0)) continue;
          // Don't suicide melee into much stronger foe unless killing a high-value target
          if (!ranged && taken >= u.hp && !kill) continue;
          potentialDmg.set(e.id, (potentialDmg.get(e.id) ?? 0) + dealt);
          const val = targetUnitValue(e);
          let score =
            (kill ? 1000 : 0) +
            6 * dealt +
            40 * val -
            3 * taken +
            (ranged && kill ? 120 : ranged ? 45 : 0);
          rawCands.push({ att: u, targetUnit: e, dealt, taken, kill, ranged, score });
        }

        for (const c of enemyCities) {
          if (!canReachToAttack(g, u, c.q, c.r)) continue;
          const { dealt, taken, ranged } = expectedCityCombat(g, u, c);
          if (wounded && !(ranged && taken === 0)) continue;
          // §2.4: Attack city with melee only when city.hp <= expected melee damage or city HP < 35%
          if (!ranged && c.hp > dealt && c.hp >= 35) continue;
          if (!ranged && taken >= u.hp && c.hp > dealt) continue;
          const canCapture =
            c.hp - dealt <= 0 &&
            myMil.some((m) => !isRangedUnit(m) && !isNavalUnit(m) && m.moves >= 1 && hexDist(m.q, m.r, c.q, c.r) === 1);
          const kill = c.hp - dealt <= 0;
          const score =
            (kill && !ranged ? 1100 : 0) +
            6 * dealt +
            40 * (canCapture ? 2.0 : 1.1) -
            3 * taken +
            (canCapture ? 300 : 0) +
            (isSiegeUnit(u) ? 90 : ranged ? 40 : 0);
          rawCands.push({ att: u, targetCity: c, dealt, taken, kill, ranged, score });
        }
      }

      if (!rawCands.length) break;

      // Apply focus-fire bonus: if combined friendly damage kills a target this turn, prioritize it!
      for (const cand of rawCands) {
        if (cand.targetUnit) {
          const e = cand.targetUnit;
          const total = potentialDmg.get(e.id) ?? 0;
          if (!cand.kill && total >= e.hp) {
            // Focus fire: ranged units soften killable target first
            cand.score += 380 + (cand.ranged ? 100 : 0);
          } else if (e.hp < 100) {
            // Prefer finishing wounded targets over spreading damage
            cand.score += (100 - e.hp) * 1.5;
          }
        }
      }

      rawCands.sort((a, b) => b.score - a.score);
      const best = rawCands[0];
      if (!best || best.score < 20) break;

      const beforeMoves = best.att.moves;
      if (best.targetUnit) attackUnit(g, best.att, best.targetUnit);
      else if (best.targetCity) attackCity(g, best.att, best.targetCity);

      if (g.units.includes(best.att) && best.att.moves === beforeMoves) {
        // Attack failed (e.g. blocked), avoid infinite loop
        retreated.add(best.att.id);
      }
    }
  };

  runAttackPass(24);

  // Phase E: city capture by healthiest adjacent melee/mounted
  for (const c of [...g.cities]) {
    if (!isHostile(g, p.id, c.ownerId) || c.hp > 15) continue;
    const capturers = unitsOf(g, p.id)
      .filter((u) => isMil(u) && !isRangedUnit(u) && !isNavalUnit(u) && u.moves >= 1 && hexDist(u.q, u.r, c.q, c.r) === 1)
      .sort((a, b) => b.hp - a.hp);
    if (capturers.length) {
      attackCity(g, capturers[0], c);
    }
  }

  // Phase D: wounded unit retreat
  for (const u of [...unitsOf(g, p.id)]) {
    if (!g.units.includes(u) || !isMil(u) || u.moves <= 0) continue;
    if (shouldRetreat(g, tm, u)) {
      if (retreatUnit(g, p, tm, u)) retreated.add(u.id);
    }
  }

  // Phase B: ranged & siege positioning + move-then-shoot
  const myMelee = () => unitsOf(g, p.id).filter((u) => isMil(u) && !isRangedUnit(u));
  for (const u of [...unitsOf(g, p.id)]) {
    if (!g.units.includes(u) || !isMil(u) || !isRangedUnit(u) || u.moves <= 0 || retreated.has(u.id)) continue;
    const ord = orders.get(u.id);
    const rng = unitRange(u);
    const tiles = reachableTiles(g, u);
    const melees = myMelee();
    const nearbyEnemies = tm.hostileUnits.filter((e) => hexDist(u.q, u.r, e.q, e.r) <= rng + 4);
    const nearbyCities = tm.hostileCities.filter((c) => hexDist(u.q, u.r, c.q, c.r) <= rng + 4);

    if (!nearbyEnemies.length && !nearbyCities.length) {
      // No immediate tactical targets: move toward operational target
      if (ord && (ord.q !== u.q || ord.r !== u.r)) {
        const d = hexDist(u.q, u.r, ord.q, ord.r);
        if (!ord.hold || d > 2) orderUnit(g, u.id, ord.q, ord.r);
      }
      continue;
    }

    let bestTile: Tile | null = null;
    let bestPos = -1e9;
    for (const t of tiles) {
      let targetsInRange = 0;
      let adjEnemyMelee = false;
      for (const e of nearbyEnemies) {
        const d = hexDist(t.q, t.r, e.q, e.r);
        if (d <= rng && lineOfSight(g, t.q, t.r, e.q, e.r)) targetsInRange += 1;
        if (d === 1 && !e.ranged) adjEnemyMelee = true;
      }
      let siegeCityRange = false;
      for (const c of nearbyCities) {
        const d = hexDist(t.q, t.r, c.q, c.r);
        if (d <= rng && lineOfSight(g, t.q, t.r, c.q, c.r)) {
          targetsInRange += 1;
          if (isSiegeUnit(u) && d === rng) siegeCityRange = true;
        }
      }
      const adjFriendlyMelee = melees.some((m) => hexDist(t.q, t.r, m.q, m.r) === 1);
      const dng = tileDanger(tm, t);
      let pos =
        (targetsInRange > 0 ? 25 : 0) +
        10 * targetsInRange +
        (adjFriendlyMelee ? 15 : 0) -
        4 * dng -
        (adjEnemyMelee && !adjFriendlyMelee ? 60 : 0) +
        (isRoughTile(t) ? 8 : 0) -
        (tm.cityBombard.has(t.i) && u.hp < 60 ? 15 : 0) +
        (siegeCityRange ? 18 : 0);
      if (ord) pos -= 2.0 * hexDist(t.q, t.r, ord.q, ord.r);
      if (pos > bestPos) {
        bestPos = pos;
        bestTile = t;
      }
    }

    if (bestTile && (bestTile.q !== u.q || bestTile.r !== u.r)) {
      orderUnit(g, u.id, bestTile.q, bestTile.r);
    }
  }

  // Move-then-shoot pass for ranged/siege units that repositioned and still have moves
  runAttackPass(12);

  // Phase C: melee screen, flanking, pillage, fortify, and operational advance
  const myRanged = unitsOf(g, p.id).filter((u) => isMil(u) && isRangedUnit(u));
  for (const u of [...unitsOf(g, p.id)]) {
    if (!g.units.includes(u) || !isMil(u) || isRangedUnit(u) || u.moves <= 0 || retreated.has(u.id)) continue;

    // Pillage hostile improvement if standing on one and safe
    const here = at(g, u.q, u.r);
    if (here && here.improvement && !here.pillaged && here.ownerId && isHostile(g, p.id, here.ownerId) && u.moves >= 1) {
      doPillage(g, u);
      if (!g.units.includes(u) || u.moves <= 0) continue;
    }

    const ord = orders.get(u.id);
    const nearbyEnemies = tm.hostileUnits.filter((e) => hexDist(u.q, u.r, e.q, e.r) <= 5);
    const nearbyCities = tm.hostileCities.filter((c) => hexDist(u.q, u.r, c.q, c.r) <= 5);

    if (!nearbyEnemies.length && !nearbyCities.length) {
      if (ord && (ord.q !== u.q || ord.r !== u.r)) {
        const d = hexDist(u.q, u.r, ord.q, ord.r);
        if (!ord.hold || d > 2) orderUnit(g, u.id, ord.q, ord.r);
        else doFortify(u);
      } else if (u.moves > 0) {
        doFortify(u);
      }
      continue;
    }

    const tiles = reachableTiles(g, u);
    let bestTile: Tile | null = null;
    let bestPos = -1e9;
    const dangerMult = u.hp < 50 ? 2 : 1;

    for (const t of tiles) {
      const dng = tileDanger(tm, t);
      // Does this tile screen a friendly ranged/siege unit (adjacent to ranged, closer to enemy)?
      let screens = false;
      for (const r of myRanged) {
        if (hexDist(t.q, t.r, r.q, r.r) === 1) {
          const nearE = nearbyEnemies[0];
          if (!nearE || hexDist(t.q, t.r, nearE.q, nearE.r) <= hexDist(r.q, r.r, nearE.q, nearE.r)) {
            screens = true;
            break;
          }
        }
      }
      const defBonus = (isRoughTile(t) ? 1 : 0) + (t.improvement === "fort" && !t.pillaged ? 1 : 0) - (t.feature === "marsh" ? 1 : 0);
      // Flanking contribution: adjacent to an enemy unit
      let flankScore = 0;
      for (const e of nearbyEnemies) {
        if (hexDist(t.q, t.r, e.q, e.r) === 1) {
          const et = at(g, e.q, e.r);
          flankScore += 1 + (et ? flankingCount(g, u, et) * 0.5 : 0);
        }
      }
      const stayFortify = t.q === u.q && t.r === u.r ? 10 : 0;
      let pos =
        (screens ? 20 : 0) +
        12 * defBonus +
        stayFortify -
        3 * dng * dangerMult +
        6 * flankScore;
      if (ord) pos -= 3.5 * hexDist(t.q, t.r, ord.q, ord.r);
      if (isWater(t) && !isNavalUnit(u)) pos -= 40;
      if (pos > bestPos) {
        bestPos = pos;
        bestTile = t;
      }
    }

    if (bestTile && (bestTile.q !== u.q || bestTile.r !== u.r)) {
      orderUnit(g, u.id, bestTile.q, bestTile.r);
      // If moved adjacent to a weak enemy, allow opportunistic follow-up attack
      if (g.units.includes(u) && u.moves >= 1) {
        const adjEnemy = g.units.find((e) => isHostile(g, p.id, e.ownerId) && hexDist(u.q, u.r, e.q, e.r) === 1);
        if (adjEnemy) {
          const { dealt, taken } = expectedUnitCombat(g, u, adjEnemy);
          if (dealt >= adjEnemy.hp || (dealt > taken * 1.2 && u.hp > 50)) {
            attackUnit(g, u, adjEnemy);
          }
        }
      }
    } else if (u.moves > 0) {
      doFortify(u);
    }
  }
}
