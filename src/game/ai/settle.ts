import { BLDG_BY, IMPROVEMENTS, NATURALS, RESOURCES, RULES } from "../data";
import { hexDist } from "../hex";
import {
  cityNumbers, itemCost, at, canFoundTerrain, citiesOf, cityDistanceOk, gatherMods,
  happiness, hasTech, isWater, luxuryCopies, neighborsOf, revealed,
} from "../model";
import type { City, Game, Player, Tile } from "../types";

export const FOUNDING_POP = RULES.foundingPop;
/** Happiness left after founding, giving the new city room to grow from population 1. */
export const SETTLE_RESERVE = 3;
const HAPPY_BLDGS = new Set(["colosseum", "circus", "zoo", "stadium"]);

export interface SettleContext {
  happy: number;
  lux: Record<string, number>;
  perLux: number;
  pending: number;
  pendingLux: Set<string>;
  coastal: number;
}

export function luxuryImprovement(p: Player, t: Tile): string | null {
  if (!t.resource || !revealed(p, t.resource)) return null;
  const res = RESOURCES[t.resource];
  if (!res || res.kind !== "luxury") return null;
  return res.impAlt && isWater(t) ? res.impAlt : res.imp;
}

export function workingLuxury(p: Player, t: Tile): boolean {
  const res = t.resource ? RESOURCES[t.resource] : null;
  if (!res || t.pillaged || !revealed(p, t.resource!)) return false;
  return t.improvement === res.imp || (!!res.impAlt && t.improvement === res.impAlt);
}

/** Unimproved, unique luxuries around a city. */
export function cityLuxuryNeeds(g: Game, p: Player, city: City, lux = luxuryCopies(g, p)): Tile[] {
  const out: Tile[] = [];
  for (let dr = -2; dr <= 2; dr++) {
    for (let dq = -2; dq <= 2; dq++) {
      if (hexDist(0, 0, dq, dr) > 2) continue;
      const t = at(g, city.q + dq, city.r + dr);
      if (!t || t.ownerId !== p.id) continue;
      if (t.cityId !== city.id && hexDist(city.q, city.r, t.q, t.r) > 1) continue;
      if (luxuryImprovement(p, t) && (lux[t.resource!] ?? 0) <= 0 && !workingLuxury(p, t)) out.push(t);
    }
  }
  return out;
}

export function settleContext(g: Game, p: Player): SettleContext {
  const mods = gatherMods(g, p);
  const lux = luxuryCopies(g, p);
  const perLux = RULES.luxHappy + mods.luxHappyBonus;
  const h = happiness(g, p);
  let pending = 0;
  const pendingLux = new Set<string>();
  const cities = citiesOf(g, p.id);

  // Happiness already under construction: count it once.
  for (const c of cities) {
    const q = c.queue[0];
    if (q?.kind === "bldg") {
      const b = BLDG_BY[q.id];
      if (q.id === "concord") pending += 2;
      else if (b && (HAPPY_BLDGS.has(b.id) || (b.happy ?? 0) > 0)) {
        const remaining = itemCost(g, p, q) - c.prodBox;
        const prod = Math.max(1, cityNumbers(g, p, c, mods).prod);
        if (remaining <= prod * 12) pending += b.happy ?? 0;
      }
    }
  }
  for (const t of g.tiles) {
    if (t.ownerId !== p.id || !t.job || !t.resource) continue;
    const imp = luxuryImprovement(p, t);
    if (!imp) continue;
    if ((t.job.kind === imp || t.job.kind === "repair") && (lux[t.resource] ?? 0) <= 0) pendingLux.add(t.resource);
  }
  pending += pendingLux.size * perLux;
  if (p.reform > 0) pending -= RULES.reformHappy;
  return { happy: h.total, lux, perLux, pending, pendingLux, coastal: mods.coastalHappy ?? 0 };
}

/** Net happiness of founding here, after the city's new luxuries are improved. */
export function siteHappiness(g: Game, p: Player, t: Tile, ctx: SettleContext): { luxuries: string[]; gain: number; net: number } {
  const luxuries = new Set<string>();
  let natural = 0;
  const claimed = [t, ...neighborsOf(g, t.q, t.r)];
  for (const n of claimed) {
    const center = n.i === t.i;
    if (n.ownerId && n.ownerId !== p.id) continue;
    if (n.natural && NATURALS[n.natural] && !n.ownerId) natural += NATURALS[n.natural].happy;
    const imp = luxuryImprovement(p, n);
    if (!imp || (ctx.lux[n.resource!] ?? 0) > 0 || ctx.pendingLux.has(n.resource!)) continue;
    if (n.elev === "mountain" || n.feature === "ice") continue;
    // Already-owned working luxuries are already included in current happiness.
    const def = IMPROVEMENTS[imp];
    if (!def) continue;
    if (hasTech(p, def.tech) || (!center && workingLuxury(p, n))) luxuries.add(n.resource!);
  }
  let gain = luxuries.size * ctx.perLux + natural;
  if (ctx.coastal && neighborsOf(g, t.q, t.r).some((n) => n.terrain === "coast")) gain += ctx.coastal;
  const net = gain - RULES.cityUnhappy - FOUNDING_POP * RULES.popUnhappy;
  return { luxuries: [...luxuries], gain, net };
}

/** Best luxury gain among visible legal sites near a city; used before training a Settler. */
export function bestNearbyGain(g: Game, p: Player, origin: { q: number; r: number }, ctx: SettleContext): number {
  let best = 0;
  for (let dr = -6; dr <= 6; dr++) {
    for (let dq = -6; dq <= 6; dq++) {
      if (hexDist(0, 0, dq, dr) > 6) continue;
      const t = at(g, origin.q + dq, origin.r + dr);
      if (!t || (!t.resource && !t.natural)) continue;
      const imp = luxuryImprovement(p, t);
      const natural = !!t.natural && !t.ownerId;
      if (!natural && (!imp || (ctx.lux[t.resource!] ?? 0) > 0 || ctx.pendingLux.has(t.resource!))) continue;
      for (const site of [t, ...neighborsOf(g, t.q, t.r)]) {
        if ((p.vis[site.i] ?? 0) === 0 && (p.vis[t.i] ?? 0) === 0) continue;
        if (site.ownerId && site.ownerId !== p.id) continue;
        if (!canFoundTerrain(site) || !cityDistanceOk(g, site.q, site.r)) continue;
        best = Math.max(best, siteHappiness(g, p, site, ctx).gain);
      }
    }
  }
  return best;
}
