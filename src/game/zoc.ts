import { hexDist } from "./hex";
import type { Game, Tile, Unit } from "./types";

export interface FortMark {
  q: number;
  r: number;
  ownerId: string;
  radius: number;
  kind: "fort" | "castle" | "star" | "line";
}

let fortCache: { turn: number; units: number; forts: FortMark[] } | null = null;

export function fortsOf(g: Game): FortMark[] {
  if (fortCache && fortCache.turn === g.turn && fortCache.units === g.units.length) return fortCache.forts;
  const out: FortMark[] = [];
  for (const t of g.tiles) {
    if (t.improvement === "fort" && t.ownerId) out.push({ q: t.q, r: t.r, ownerId: t.ownerId, radius: 1, kind: "fort" });
    if (t.improvement === "castle" && t.ownerId) out.push({ q: t.q, r: t.r, ownerId: t.ownerId, radius: 2, kind: "castle" });
    if (t.improvement === "starfort" && t.ownerId) out.push({ q: t.q, r: t.r, ownerId: t.ownerId, radius: 2, kind: "star" });
    if (t.improvement === "line" && t.ownerId) out.push({ q: t.q, r: t.r, ownerId: t.ownerId, radius: 1, kind: "line" });
  }
  for (const c of g.cities) {
    if (c.buildings.includes("castle")) out.push({ q: c.q, r: c.r, ownerId: c.ownerId, radius: 2, kind: "castle" });
    if (c.buildings.includes("starfort")) out.push({ q: c.q, r: c.r, ownerId: c.ownerId, radius: 2, kind: "star" });
  }
  const forts = out.filter((f) => g.units.some((u) => u.ownerId === f.ownerId && u.q === f.q && u.r === f.r));
  fortCache = { turn: g.turn, units: g.units.length, forts };
  return forts;
}

export function enemyZoc(g: Game, unit: Unit, tile: Tile): FortMark | null {
  for (const f of fortsOf(g)) {
    if (f.ownerId === unit.ownerId) continue;
    const owner = g.players.find((p) => p.id === f.ownerId);
    const mover = g.players.find((p) => p.id === unit.ownerId);
    const war = !!owner && !!mover && owner.warWith.includes(mover.id);
    if (!war && f.ownerId !== "barb") {
      /* peace: ZOC does not stop movement; tolls are handled on routes */
      continue;
    }
    if (hexDist(f.q, f.r, tile.q, tile.r) <= f.radius && !(tile.q === f.q && tile.r === f.r)) return f;
    if (tile.q === f.q && tile.r === f.r) return f;
  }
  return null;
}

export function roadBonusBlocked(g: Game, unit: Unit, tile: Tile): boolean {
  return !!enemyZoc(g, unit, tile);
}
