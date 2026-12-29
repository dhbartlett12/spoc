import { UNITS } from "../data";
import { hexDist } from "../hex";
import { at, cityStrength, isHostile, isMil, unitsOf } from "../model";
import { injuredPenalty, unitRange } from "../actions";
import type { City, Game, Player, Tile } from "../types";
import type { ThreatMap } from "./types";

/**
 * §2.2 Threat / danger map.
 * Cached per AI turn in a Map keyed by tile index.
 * O(visible hostile units * small hex disk) so it stays fast on 144x144 maps.
 */
export function buildThreatMap(g: Game, p: Player): ThreatMap {
  const danger = new Map<number, number>();
  const attackers = new Map<number, number>();
  const cityBombard = new Set<number>();
  const hostileUnits: ThreatMap["hostileUnits"] = [];
  const hostileCities: ThreatMap["hostileCities"] = [];

  for (const u of g.units) {
    if (!isMil(u) || !isHostile(g, p.id, u.ownerId)) continue;
    const ut = at(g, u.q, u.r);
    if (!ut || (p.vis[ut.i] ?? 0) === 0) continue;
    const def = UNITS[u.kind];
    if (!def) continue;
    const rng = unitRange(u);
    const ranged = def.ranged > 0 && rng > 0;
    const str = Math.max(1, (ranged ? def.ranged : def.str) * injuredPenalty(u.hp));
    const moves = Math.max(1, def.moves);
    hostileUnits.push({ id: u.id, q: u.q, r: u.r, str, range: rng, moves, ranged, ownerId: u.ownerId });

    const reach = Math.min(5, moves + rng + 1);
    const attackReach = moves + rng;
    const rMult = ranged ? 1.1 : 1;
    for (let dr = -reach; dr <= reach; dr++) {
      for (let dq = -reach; dq <= reach; dq++) {
        const d = hexDist(0, 0, dq, dr);
        if (d > reach) continue;
        const t = at(g, u.q + dq, u.r + dr);
        if (!t || (p.vis[t.i] ?? 0) === 0) continue;
        const contrib = str * Math.max(0, 1 - d / (moves + rng + 1)) * rMult;
        if (contrib > 0) danger.set(t.i, (danger.get(t.i) ?? 0) + contrib);
        if (d <= attackReach) attackers.set(t.i, (attackers.get(t.i) ?? 0) + 1);
      }
    }
  }

  for (const c of g.cities) {
    if (!isHostile(g, p.id, c.ownerId)) continue;
    const ct = at(g, c.q, c.r);
    if (!ct || (p.vis[ct.i] ?? 0) === 0) continue;
    const cstr = cityStrength(g, c);
    hostileCities.push({ id: c.id, q: c.q, r: c.r, str: cstr, ownerId: c.ownerId });
    for (let dr = -2; dr <= 2; dr++) {
      for (let dq = -2; dq <= 2; dq++) {
        const d = hexDist(0, 0, dq, dr);
        if (d > 2) continue;
        const t = at(g, c.q + dq, c.r + dr);
        if (!t) continue;
        cityBombard.add(t.i);
        danger.set(t.i, (danger.get(t.i) ?? 0) + cstr * 0.6);
        attackers.set(t.i, (attackers.get(t.i) ?? 0) + 1);
      }
    }
  }

  // Subtract friendly military presence adjacent to threatened tiles
  if (danger.size > 0) {
    for (const f of unitsOf(g, p.id)) {
      if (!isMil(f)) continue;
      const fdef = UNITS[f.kind];
      const fstr = Math.max(1, (fdef?.str ?? 4) * injuredPenalty(f.hp)) * 0.25;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dq = -1; dq <= 1; dq++) {
          if (hexDist(0, 0, dq, dr) > 1) continue;
          const t = at(g, f.q + dq, f.r + dr);
          if (!t) continue;
          const cur = danger.get(t.i);
          if (cur !== undefined) {
            const next = Math.max(0, cur - fstr);
            if (next <= 0.01) danger.delete(t.i);
            else danger.set(t.i, next);
          }
        }
      }
    }
  }

  return { danger, attackers, cityBombard, hostileUnits, hostileCities };
}

export function tileDanger(tm: ThreatMap, tile: Tile | undefined): number {
  return tile ? (tm.danger.get(tile.i) ?? 0) : 0;
}

export function tileAttackers(tm: ThreatMap, tile: Tile | undefined): number {
  return tile ? (tm.attackers.get(tile.i) ?? 0) : 0;
}

export function cityDanger(g: Game, tm: ThreatMap, city: City): number {
  const t = at(g, city.q, city.r);
  let d = tileDanger(tm, t);
  for (const e of tm.hostileUnits) {
    const dist = hexDist(city.q, city.r, e.q, e.r);
    if (dist <= 4) d += e.str * (1 - dist / 5) * 0.5;
  }
  return d;
}
