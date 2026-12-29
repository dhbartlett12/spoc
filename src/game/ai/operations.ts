import { declareWar, passable } from "../actions";
import { marchToWar } from "../events";
import { UNITS } from "../data";
import { hexDist } from "../hex";
import {
  at,
  citiesOf,
  cityStrength,
  isMil,
  isWater,
  neighborsOf,
  playerBy,
  unitsOf,
} from "../model";
import type { City, Game, Player, Tile, Unit } from "../types";
import type { Operation, ThreatMap } from "./types";
import { aiStateOf } from "./strategy";
import { cityDanger, tileDanger } from "./threat";
import type { UnitOrder } from "./tactical";

/** Pick best visible target city for war with enemyId (§2.4). */
export function pickWarTargetCity(g: Game, p: Player, enemyId: string): City | null {
  const ownCities = citiesOf(g, p.id);
  if (!ownCities.length) return null;
  let best: City | null = null;
  let bestScore = -1e9;
  const enemyCities = citiesOf(g, enemyId);
  const visible = enemyCities.filter((c) => {
    const ct = at(g, c.q, c.r);
    return !!ct && (p.vis[ct.i] ?? 0) > 0;
  });
  const pool = visible.length ? visible : enemyCities;
  for (const c of pool) {
    let minD = 99;
    for (const oc of ownCities) minD = Math.min(minD, hexDist(c.q, c.r, oc.q, oc.r));
    const val = 10 + c.pop * 2 + c.buildings.length * 1.5;
    const score = val - 2.5 * minD - 1.5 * cityStrength(g, c) + (c.capital ? 8 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

/** Pick a passable, low-danger staging tile 3-4 tiles from target city (§2.4). */
export function pickStagingTile(g: Game, p: Player, tm: ThreatMap, target: City): Tile | null {
  const ownCities = citiesOf(g, p.id);
  let best: Tile | null = null;
  let bestScore = -1e9;
  for (let dr = -4; dr <= 4; dr++) {
    for (let dq = -4; dq <= 4; dq++) {
      const d = hexDist(0, 0, dq, dr);
      if (d < 3 || d > 4) continue;
      const t = at(g, target.q + dq, target.r + dr);
      if (!t || isWater(t) || t.elev === "mountain") continue;
      if (t.ownerId && t.ownerId !== p.id && t.ownerId === target.ownerId) continue;
      let minOwn = 99;
      for (const oc of ownCities) minOwn = Math.min(minOwn, hexDist(t.q, t.r, oc.q, oc.r));
      const score = -tileDanger(tm, t) * 2 - minOwn * 1.5 + (t.ownerId === p.id ? 6 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }
  }
  return best;
}

/**
 * §2.4 Operational layer: DEFEND_CITY, MUSTER -> SIEGE, ESCORT_SETTLER, HUNT_BARBS, plus homeland orders.
 */
export function planOperations(g: Game, p: Player, tm: ThreatMap): Map<string, UnitOrder> {
  const st = aiStateOf(p);
  const orders = new Map<string, UnitOrder>();
  const allMil = unitsOf(g, p.id).filter((u) => isMil(u) && UNITS[u.kind]?.cls !== "naval");
  const idle = new Set(allMil.map((u) => u.id));
  const byId = new Map(allMil.map((u) => [u.id, u]));
  const cities = citiesOf(g, p.id);
  const ops: Operation[] = [];

  const takeNearest = (q: number, r: number, count: number, filter?: (u: Unit) => boolean): Unit[] => {
    const cands = [...idle]
      .map((id) => byId.get(id)!)
      .filter((u) => u && (!filter || filter(u)))
      .sort((a, b) => hexDist(a.q, a.r, q, r) - hexDist(b.q, b.r, q, r));
    const picked = cands.slice(0, count);
    for (const u of picked) idle.delete(u.id);
    return picked;
  };

  // 1. DEFEND_CITY for threatened cities
  for (const c of cities) {
    const cd = cityDanger(g, tm, c);
    const enemyClose = tm.hostileUnits.some((e) => hexDist(c.q, c.r, e.q, e.r) <= 4);
    if (cd > 6 || enemyClose || c.hp < 95) {
      const need = Math.min(4, Math.max(2, Math.ceil(cd / 12)));
      const defenders = takeNearest(c.q, c.r, need);
      if (defenders.length) {
        ops.push({
          id: "op" + st.nextOpId++,
          kind: "DEFEND_CITY",
          targetQ: c.q,
          targetR: c.r,
          targetCityId: c.id,
          unitIds: defenders.map((u) => u.id),
          started: g.turn,
          phase: "defend",
        });
        for (const u of defenders) orders.set(u.id, { q: c.q, r: c.r, kind: "DEFEND_CITY" });
      }
    }
  }

  // 2. ESCORT_SETTLER for settlers in or near danger
  for (const s of unitsOf(g, p.id)) {
    if (s.kind !== "settler") continue;
    const stTile = at(g, s.q, s.r);
    const nearThreat = tileDanger(tm, stTile) > 0 || tm.hostileUnits.some((e) => hexDist(s.q, s.r, e.q, e.r) <= 5);
    if (!nearThreat) continue;
    const escorts = takeNearest(s.q, s.r, 1, (u) => u.kind !== "scout" && hexDist(u.q, u.r, s.q, s.r) <= 6);
    if (escorts.length) {
      ops.push({
        id: "op" + st.nextOpId++,
        kind: "ESCORT_SETTLER",
        targetQ: s.q,
        targetR: s.r,
        escortUnitId: s.id,
        unitIds: [escorts[0].id],
        started: g.turn,
        phase: "active",
      });
      orders.set(escorts[0].id, { q: s.q, r: s.r, kind: "ESCORT_SETTLER" });
    }
  }

  // 3. War plans: MUSTER -> declare war -> SIEGE
  // Also ensure any existing war has a war plan
  for (const enemyId of p.warWith) {
    if (!st.wars[enemyId]) {
      const target = pickWarTargetCity(g, p, enemyId);
      if (target) {
        const stage = pickStagingTile(g, p, tm, target);
        st.wars[enemyId] = {
          targetCityId: target.id,
          stagingQ: stage?.q ?? target.q,
          stagingR: stage?.r ?? target.r,
          started: g.turn,
          phase: "siege",
        };
      }
    }
  }

  for (const [enemyId, plan] of Object.entries(st.wars)) {
    const enemy = playerBy(g, enemyId);
    if (!enemy || enemy.eliminated) {
      delete st.wars[enemyId];
      continue;
    }
    let target = g.cities.find((c) => c.id === plan.targetCityId && c.ownerId === enemyId) ?? null;
    if (!target) {
      target = pickWarTargetCity(g, p, enemyId);
      if (!target) {
        delete st.wars[enemyId];
        continue;
      }
      plan.targetCityId = target.id;
      const stage = pickStagingTile(g, p, tm, target);
      if (stage) {
        plan.stagingQ = stage.q;
        plan.stagingR = stage.r;
      }
    }

    const atWar = p.warWith.includes(enemyId);
    if (atWar && plan.phase === "muster") plan.phase = "siege";

    // Assign idle combat units (non-scout)
    const assigned = takeNearest(plan.stagingQ, plan.stagingR, Math.max(3, idle.size), (u) => u.kind !== "scout");
    if (!assigned.length) continue;

    if (plan.phase === "muster" && !atWar) {
      const assembled = assigned.filter((u) => hexDist(u.q, u.r, plan.stagingQ, plan.stagingR) <= 2).length;
      const ready = assembled >= Math.ceil(assigned.length * 0.7) || g.turn - plan.started >= 6;
      if (ready && assigned.length >= 3) {
        if (!p.truceUntil[enemyId] || g.turn >= p.truceUntil[enemyId]) {
          declareWar(g, p, enemy);
          marchToWar(g, p, enemy);
          plan.phase = "siege";
        }
      }
      if (plan.phase === "muster") {
        ops.push({
          id: "op" + st.nextOpId++,
          kind: "MUSTER",
          targetQ: target.q,
          targetR: target.r,
          stagingQ: plan.stagingQ,
          stagingR: plan.stagingR,
          targetCityId: target.id,
          enemyId,
          unitIds: assigned.map((u) => u.id),
          started: plan.started,
          phase: "muster",
        });
        for (const u of assigned) orders.set(u.id, { q: plan.stagingQ, r: plan.stagingR, kind: "MUSTER", hold: true });
        continue;
      }
    }

    // SIEGE: advance together toward target city (slowest/siege pace)
    ops.push({
      id: "op" + st.nextOpId++,
      kind: "SIEGE",
      targetQ: target.q,
      targetR: target.r,
      stagingQ: plan.stagingQ,
      stagingR: plan.stagingR,
      targetCityId: target.id,
      enemyId,
      unitIds: assigned.map((u) => u.id),
      started: plan.started,
      phase: "siege",
    });
    const sieges = assigned.filter((u) => UNITS[u.kind]?.cls === "siege");
    const slowestDist = sieges.length
      ? Math.max(...sieges.map((s) => hexDist(s.q, s.r, target!.q, target!.r)))
      : 0;
    for (const u of assigned) {
      const myDist = hexDist(u.q, u.r, target.q, target.r);
      // If a siege unit is lagging behind by >2 tiles, faster units wait near it rather than charging in alone
      const hold = sieges.length > 0 && UNITS[u.kind]?.cls !== "siege" && myDist + 3 < slowestDist;
      orders.set(u.id, { q: target.q, r: target.r, kind: "SIEGE", hold });
    }
  }

  // 4. HUNT_BARBS if not at war and a camp is nearby
  if (p.warWith.length === 0 && idle.size > 0 && cities.length > 0) {
    const cap = cities[0];
    const camp = g.camps
      .filter((c) => hexDist(cap.q, cap.r, c.q, c.r) <= 10)
      .sort((a, b) => hexDist(cap.q, cap.r, a.q, a.r) - hexDist(cap.q, cap.r, b.q, b.r))[0];
    if (camp) {
      const hunters = takeNearest(camp.q, camp.r, 2, (u) => u.kind !== "scout");
      if (hunters.length) {
        ops.push({
          id: "op" + st.nextOpId++,
          kind: "HUNT_BARBS",
          targetQ: camp.q,
          targetR: camp.r,
          unitIds: hunters.map((u) => u.id),
          started: g.turn,
          phase: "active",
        });
        for (const u of hunters) orders.set(u.id, { q: camp.q, r: camp.r, kind: "HUNT_BARBS" });
      }
    }
  }

  // 5. Homeland orders for remaining idle units: scouts explore, garrisons return to cities
  for (const id of idle) {
    const u = byId.get(id)!;
    if (u.kind === "scout" || (g.turn < 35 && cities.length <= 2 && p.warWith.length === 0)) {
      const fog = findExploreTile(g, p, u);
      if (fog) {
        orders.set(u.id, { q: fog.q, r: fog.r, kind: "EXPLORE" });
        continue;
      }
    }
    if (cities.length) {
      const nearest = [...cities].sort((a, b) => hexDist(u.q, u.r, a.q, a.r) - hexDist(u.q, u.r, b.q, b.r))[0];
      orders.set(u.id, { q: nearest.q, r: nearest.r, kind: "GARRISON", hold: true });
    }
  }

  st.ops = ops;
  return orders;
}

function findExploreTile(g: Game, p: Player, u: Unit): Tile | null {
  let best: Tile | null = null;
  let bestScore = -1e9;
  for (let dr = -6; dr <= 6; dr += 2) {
    for (let dq = -6; dq <= 6; dq += 2) {
      const d = hexDist(0, 0, dq, dr);
      if (d < 2 || d > 6) continue;
      const t = at(g, u.q + dq, u.r + dr);
      if (!t || !passable(g, u, t)) continue;
      const unseen = neighborsOf(g, t.q, t.r).filter((n) => (p.vis[n.i] ?? 0) === 0).length;
      if (unseen === 0) continue;
      const score = unseen * 4 - d;
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    }
  }
  return best;
}
