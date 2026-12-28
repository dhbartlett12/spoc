import { RULES, RESOURCES } from "./data";
import { dirIndex, hexDist, oddrToAxial } from "./hex";
import { hash2, makeRng } from "./rng";
import type { Tile } from "./types";

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function noise(x: number, y: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const v = (ix: number, iy: number) => hash2(ix, iy, seed);
  const a = v(x0, y0) * (1 - fx) + v(x0 + 1, y0) * fx;
  const b = v(x0, y0 + 1) * (1 - fx) + v(x0 + 1, y0 + 1) * fx;
  return a * (1 - fy) + b * fy;
}

function fbm(x: number, y: number, seed: number): number {
  let v = 0;
  let a = 0.55;
  let f = 1;
  for (let i = 0; i < 4; i++) {
    v += a * noise(x * f, y * f, seed + i * 19);
    a *= 0.5;
    f *= 2;
  }
  return v;
}

export interface GenResult {
  tiles: Tile[];
  starts: { q: number; r: number }[];
  camps: { q: number; r: number }[];
  rng: number;
}

export function generate(seed: number, width = RULES.mapW, height = RULES.mapH, startCount = 30): GenResult {
  const W = width;
  const H = height;
  const rng = makeRng(seed ^ 0x9e3779b9);
  const tiles: Tile[] = [];
  let i = 0;
  for (let row = 0; row < H; row++) {
    for (let col = 0; col < W; col++) {
      const { q, r } = oddrToAxial(col, row);
      const dx = (col + 0.5) / W - 0.5;
      const dy = (row + 0.5) / H - 0.5;
      const mask = (dx * dx) / (0.46 * 0.46) + (dy * dy) / (0.4 * 0.4);
      const height = fbm(col * 0.16, row * 0.16, seed) - Math.max(0, mask - 0.62) * 0.85;
      const moist = fbm(col * 0.14 + 20, row * 0.14, seed + 11);
      const lat = 1 - Math.abs(row / (H - 1) - 0.5) * 2;
      const temp = lat * 0.75 + fbm(col * 0.1, row * 0.1, seed + 23) * 0.35;
      const tile: Tile = {
        i,
        q,
        r,
        terrain: "ocean",
        elev: "flat",
        feature: "none",
        resource: null,
        improvement: null,
        pillaged: false,
        road: false,
        riverEdges: 0,
        height,
        moist,
        temp,
        ownerId: null,
        cityId: null,
        natural: null,
        job: null,
      };
      tiles.push(tile);
      i += 1;
    }
  }
  const byKey = new Map<string, Tile>();
  for (const t of tiles) byKey.set(`${t.q},${t.r}`, t);
  const neigh = (t: Tile) => {
    const out: Tile[] = [];
    const dirs: [number, number][] = [
      [1, 0],
      [0, 1],
      [-1, 1],
      [-1, 0],
      [0, -1],
      [1, -1],
    ];
    for (const [dq, dr] of dirs) {
      const n = byKey.get(`${t.q + dq},${t.r + dr}`);
      if (n) out.push(n);
    }
    return out;
  };

  for (const t of tiles) {
    const edge = t.q < -2 || false;
    void edge;
    if (t.height < 0.4) t.terrain = "ocean";
    else t.terrain = "grassland";
  }
  // Force a watery rim so the continent has a coast.
  for (const t of tiles) {
    const col = t.q + (t.r - (t.r & 1)) / 2;
    const row = t.r;
    if (col < 1 || row < 1 || col > W - 2 || row > H - 2) t.terrain = "ocean";
  }
  const ocean = new Set<number>();
  const q: Tile[] = [];
  for (const t of tiles) {
    const col = t.q + (t.r - (t.r & 1)) / 2;
    const row = t.r;
    if (t.terrain === "ocean" && (col <= 1 || row <= 1 || col >= W - 2 || row >= H - 2)) {
      ocean.add(t.i);
      q.push(t);
    }
  }
  while (q.length) {
    const t = q.pop()!;
    for (const n of neigh(t)) {
      if (n.terrain === "ocean" && !ocean.has(n.i)) {
        ocean.add(n.i);
        q.push(n);
      }
    }
  }
  for (const t of tiles) {
    if (t.terrain === "ocean" && !ocean.has(t.i)) t.terrain = "lake";
  }
  for (const t of tiles) {
    if (t.terrain !== "ocean") continue;
    if (neigh(t).some((n) => n.terrain !== "ocean" && n.terrain !== "lake" && n.terrain !== "coast")) t.terrain = "coast";
  }
  // Second pass: coast neighbors of land that are still ocean (the check above uses pre-coast land).
  for (const t of tiles) {
    if (t.terrain === "ocean" && neigh(t).some((n) => !["ocean", "coast", "lake"].includes(n.terrain))) t.terrain = "coast";
  }

  const land = (t: Tile) => !["ocean", "coast", "lake"].includes(t.terrain);

  for (const t of tiles) {
    if (!land(t)) continue;
    if (t.temp < 0.28) t.terrain = "snow";
    else if (t.temp < 0.4) t.terrain = "tundra";
    else if (t.moist < 0.34 && t.temp > 0.55) t.terrain = "desert";
    else if (t.moist < 0.46) t.terrain = "plains";
    else t.terrain = "grassland";
    if (t.height > 0.72) t.elev = "mountain";
    else if (t.height > 0.57 && hash2(t.q, t.r, seed + 4) > 0.28) t.elev = "hill";
  }

  // Rivers from high ground.
  const springs = tiles
    .filter((t) => land(t) && t.elev !== "flat" && t.height > 0.6)
    .sort((a, b) => b.height - a.height)
    .slice(0, 22);
  let rivers = 0;
  const waterDist = (t: Tile) => {
    let best = 99;
    for (const o of tiles) {
      if (o.terrain !== "ocean" && o.terrain !== "coast" && o.terrain !== "lake") continue;
      best = Math.min(best, hexDist(t.q, t.r, o.q, o.r));
      if (best <= 1) break;
    }
    return best;
  };
  for (const spring of springs) {
    if (rivers >= 12) break;
    let cur = spring;
    const seen = new Set<number>();
    let steps = 0;
    for (; steps < 28; steps++) {
      if (seen.has(cur.i)) break;
      seen.add(cur.i);
      let next: Tile | null = null;
      let best = cur.height;
      for (const n of neigh(cur)) {
        if (seen.has(n.i)) continue;
        if (n.height < best - 0.002) {
          best = n.height;
          next = n;
        }
      }
      if (!next) {
        let far = waterDist(cur);
        for (const n of neigh(cur)) {
          if (seen.has(n.i)) continue;
          const d = waterDist(n);
          if (d < far) {
            far = d;
            next = n;
          }
        }
      }
      if (!next) break;
      markRiver(cur, next);
      if (!land(next)) break;
      cur = next;
    }
    if (steps > 3) rivers += 1;
  }

  for (const t of tiles) {
    if (!land(t) || t.elev === "mountain") continue;
    if (t.terrain === "desert" && t.riverEdges && t.elev === "flat") t.feature = "floodplains";
    else if (t.terrain === "desert" && t.moist > 0.3 && hash2(t.q, t.r, seed + 8) > 0.92) t.feature = "oasis";
    else if ((t.terrain === "grassland" || t.terrain === "plains") && t.temp > 0.62 && t.moist > 0.58) t.feature = "jungle";
    else if (t.terrain !== "desert" && t.terrain !== "snow" && t.moist > 0.52 && hash2(t.q, t.r, seed + 5) > 0.38) t.feature = "forest";
    else if (t.terrain === "grassland" && t.moist > 0.72 && t.elev === "flat" && hash2(t.q, t.r, seed + 6) > 0.8) t.feature = "marsh";
    if (t.terrain === "snow" && hash2(t.q, t.r, seed + 7) > 0.55) t.feature = "none";
  }
  for (const t of tiles) {
    if ((t.terrain === "ocean" || t.terrain === "coast") && t.temp < 0.3) t.feature = "ice";
  }

  const starts = pickStarts(tiles, W, H, startCount);
  for (const s of starts) {
    if (tiles.some((t) => t.riverEdges && hexDist(t.q, t.r, s.q, s.r) <= 4)) continue;
    const spring = tiles
      .filter((t) => land(t) && t.elev !== "flat" && hexDist(t.q, t.r, s.q, s.r) <= 8)
      .sort((a, b) => b.height - a.height)[0]
      ?? tiles.filter((t) => land(t) && t.elev !== "flat").sort((a, b) => hexDist(a.q, a.r, s.q, s.r) - hexDist(b.q, b.r, s.q, s.r))[0];
    if (!spring) continue;
    let cur = spring;
    const seen = new Set<number>();
    for (let steps = 0; steps < 24; steps++) {
      if (seen.has(cur.i)) break;
      seen.add(cur.i);
      let next: Tile | null = null;
      let best = hexDist(cur.q, cur.r, s.q, s.r) > 2 ? hexDist(cur.q, cur.r, s.q, s.r) : waterDist(cur);
      for (const n of neigh(cur)) {
        if (seen.has(n.i)) continue;
        const d = hexDist(cur.q, cur.r, s.q, s.r) > 2 ? hexDist(n.q, n.r, s.q, s.r) : waterDist(n);
        if (d < best) {
          best = d;
          next = n;
        }
      }
      if (!next) break;
      markRiver(cur, next);
      if (!land(next)) break;
      cur = next;
    }
  }
  for (const s of starts) {
    const home = byKey.get(`${s.q},${s.r}`);
    if (home) {
      home.elev = "flat";
      if (home.terrain === "desert" || home.terrain === "tundra" || home.terrain === "snow") home.terrain = "grassland";
      if (home.feature === "marsh" || home.feature === "jungle") home.feature = "none";
    }
  }
  placeResources(tiles, starts, rng);
  placeWonders(tiles, starts, rng);
  placeRuins(tiles, starts, rng);
  placeVillages(tiles, starts, rng);
  markNavigableRivers(tiles, W);
  const camps = placeCamps(tiles, starts, rng);
  return { tiles, starts, camps, rng: rng.state() };
}

function markRiver(a: Tile, b: Tile) {
  const d1 = dirIndex(b.q - a.q, b.r - a.r);
  const d2 = dirIndex(a.q - b.q, a.r - b.r);
  if (d1 >= 0) a.riverEdges |= 1 << d1;
  if (d2 >= 0) b.riverEdges |= 1 << d2;
}

function landTile(t: Tile): boolean {
  return !["ocean", "coast", "lake"].includes(t.terrain) && t.elev !== "mountain" && t.feature !== "ice";
}

function pickStarts(tiles: Tile[], W: number, H: number, count: number): { q: number; r: number }[] {
  const scored = tiles
    .filter((t) => landTile(t) && t.terrain !== "snow")
    .map((t) => {
      let s = t.terrain === "grassland" ? 6 : 4;
      if (t.riverEdges) s += 5;
      if (t.elev === "hill") s -= 1;
      if (t.feature === "forest") s += 1;
      const col = t.q + (t.r - (t.r & 1)) / 2;
      if (col < 3 || col > W - 4 || t.r < 2 || t.r > H - 3) s -= 6;
      return { t, s };
    })
    .sort((a, b) => b.s - a.s);
  const gap = Math.max(6, Math.floor(Math.min(W, H) / Math.ceil(Math.sqrt(count) + 1)));
  for (const min of [gap, gap - 2, gap - 3, 5, 4]) {
    const picked: Tile[] = [];
    for (const row of scored) {
      if (picked.every((p) => hexDist(p.q, p.r, row.t.q, row.t.r) >= min)) picked.push(row.t);
      if (picked.length === count) return picked.map((t) => ({ q: t.q, r: t.r }));
    }
  }
  return scored.slice(0, count).map((row) => ({ q: row.t.q, r: row.t.r }));
}

function placeResources(tiles: Tile[], starts: { q: number; r: number }[], rng: ReturnType<typeof makeRng>) {
  const near = (s: { q: number; r: number }, d0: number, d1: number) =>
    tiles.filter((t) => {
      const d = hexDist(s.q, s.r, t.q, t.r);
      return d >= d0 && d <= d1;
    });
  const ok = (t: Tile, id: string) => {
    if (t.resource || t.elev === "mountain" || t.natural) return false;
    const res = RESOURCES[id];
    if (!res) return false;
    if (res.terrains && !res.terrains.includes(t.terrain)) return false;
    if (res.hill && t.elev !== "hill") return false;
    if (res.flat && t.elev !== "flat") return false;
    if (res.features && !res.features.includes(t.feature)) return false;
    const sea = id === "fish" || id === "whales" || id === "pearls" || id === "crab";
    if (sea && t.terrain !== "coast") return false;
    if (!sea && id !== "oil" && ["ocean", "coast", "lake"].includes(t.terrain)) return false;
    if (id === "oil" && ["ocean", "lake"].includes(t.terrain)) return false;
    if (id === "oil" && t.terrain !== "coast" && t.elev === "hill") return false;
    return true;
  };
  const put = (pool: Tile[], id: string) => {
    const opts = pool.filter((t) => ok(t, id));
    if (!opts.length) return false;
    const t = opts[rng.int(opts.length)];
    t.resource = id;
    return true;
  };
  for (const s of starts) {
    const ring = near(s, 1, 2);
    const foods = ["wheat", "cattle", "deer", "bananas", "sheep", "fish"];
    for (const id of foods) if (put(ring, id)) break;
    const lux = ["wine", "cotton", "salt", "gems", "silk", "spices", "ivory", "dyes", "incense", "marble", "furs", "goldOre", "silver"];
    for (let n = 0; n < lux.length; n++) {
      const id = lux[rng.int(lux.length)];
      if (put(ring, id)) break;
    }
    const strat = rng.next() < 0.5 ? "horses" : "iron";
    put(near(s, 2, 5), strat);
  }
  const bonus = ["wheat", "cattle", "deer", "fish", "sheep", "stone", "bananas", "whales"];
  const lux = ["gems", "goldOre", "silver", "spices", "silk", "wine", "ivory", "salt", "cotton", "dyes", "furs", "marble", "incense", "pearls", "sugar", "citrus", "copper", "crab", "truffles"];
  const scatter = Math.max(28, Math.round(tiles.length / 80));
  for (let n = 0; n < scatter; n++) put(tiles, bonus[rng.int(bonus.length)]);
  for (let n = 0; n < 18; n++) {
    const id = lux[rng.int(lux.length)];
    const opts = tiles.filter((t) => ok(t, id) && !tiles.some((o) => o.resource === id && hexDist(o.q, o.r, t.q, t.r) < 5));
    if (opts.length) opts[rng.int(opts.length)].resource = id;
  }
  for (let n = 0; n < 6; n++) put(tiles, rng.next() < 0.5 ? "horses" : "iron");
  const late = ["coal", "oil", "aluminum", "uranium"];
  for (let n = 0; n < 10; n++) put(tiles, late[rng.int(late.length)]);
}

function placeWonders(tiles: Tile[], starts: { q: number; r: number }[], rng: ReturnType<typeof makeRng>) {
  const far = (t: Tile) => starts.every((s) => hexDist(s.q, s.r, t.q, t.r) >= 4);
  const groves = tiles.filter((t) => far(t) && t.feature === "forest" && t.terrain === "grassland" && t.elev !== "mountain" && !t.resource);
  if (groves.length) groves[rng.int(groves.length)].natural = "oldgrove";
  const wells = tiles.filter((t) => far(t) && t.riverEdges && landTile(t) && !t.resource && !t.natural && t.elev === "flat");
  if (wells.length) wells[rng.int(wells.length)].natural = "quietwell";
}

function placeRuins(tiles: Tile[], starts: { q: number; r: number }[], rng: ReturnType<typeof makeRng>) {
  const opts = tiles.filter((t) => landTile(t) && t.elev === "flat" && t.feature === "none" && !t.resource && !t.natural && starts.every((s) => hexDist(s.q, s.r, t.q, t.r) >= 3));
  const want = Math.max(8, Math.round(tiles.length / 180));
  const placed: Tile[] = [];
  for (let n = 0; n < want && opts.length; n++) {
    const i = rng.int(opts.length);
    const t = opts.splice(i, 1)[0];
    if (placed.some((o) => hexDist(o.q, o.r, t.q, t.r) < 4)) continue;
    t.feature = "ruin";
    placed.push(t);
  }
  for (const s of starts) {
    if (tiles.some((t) => t.feature === "ruin" && hexDist(t.q, t.r, s.q, s.r) <= 6)) continue;
    const near = tiles.filter((t) => landTile(t) && t.elev === "flat" && t.feature === "none" && !t.resource && !t.natural && hexDist(t.q, t.r, s.q, s.r) >= 3 && hexDist(t.q, t.r, s.q, s.r) <= 5);
    if (!near.length) continue;
    near[rng.int(near.length)].feature = "ruin";
  }
}

function placeVillages(tiles: Tile[], starts: { q: number; r: number }[], rng: ReturnType<typeof makeRng>) {
  const opts = tiles.filter((t) => landTile(t) && t.elev === "flat" && t.feature === "none" && !t.resource && !t.natural && starts.every((s) => hexDist(s.q, s.r, t.q, t.r) >= 3));
  const want = Math.max(6, Math.round(tiles.length / 220));
  const placed: Tile[] = [];
  for (let n = 0; n < want && opts.length; n++) {
    const i = rng.int(opts.length);
    const t = opts.splice(i, 1)[0];
    if (placed.some((o) => hexDist(o.q, o.r, t.q, t.r) < 5)) continue;
    t.feature = "village";
    placed.push(t);
  }
  for (const s of starts) {
    if (tiles.some((t) => t.feature === "village" && hexDist(t.q, t.r, s.q, s.r) <= 7)) continue;
    const near = tiles.filter((t) => landTile(t) && t.elev === "flat" && t.feature === "none" && !t.resource && !t.natural && hexDist(t.q, t.r, s.q, s.r) >= 4 && hexDist(t.q, t.r, s.q, s.r) <= 6);
    if (!near.length) continue;
    near[rng.int(near.length)].feature = "village";
  }
}

function placeCamps(tiles: Tile[], starts: { q: number; r: number }[], rng: ReturnType<typeof makeRng>): { q: number; r: number }[] {
  const opts = tiles.filter(
    (t) =>
      landTile(t) &&
      !t.resource &&
      !t.natural &&
      (t.feature === "forest" || t.feature === "jungle" || t.terrain === "plains") &&
      starts.every((s) => hexDist(s.q, s.r, t.q, t.r) >= 6),
  );
  const camps: { q: number; r: number }[] = [];
  for (let n = 0; n < 6 && opts.length; n++) {
    const i = rng.int(opts.length);
    const t = opts.splice(i, 1)[0];
    camps.push({ q: t.q, r: t.r });
  }
  return camps;
}

/**
 * Marks major navigable river arteries. Each artery is a chain of land tiles
 * running from inland high ground down to a tile beside the coast or ocean.
 * Existing hex-edge rivers that are not part of an artery stay fresh-water only.
 */
export function markNavigableRivers(tiles: Tile[], W: number) {
  for (const t of tiles) t.navRiver = false;
  const byKey = new Map<string, Tile>();
  for (const t of tiles) byKey.set(t.q + "," + t.r, t);
  const neigh = (t: Tile) => {
    const out: Tile[] = [];
    for (const [dq, dr] of [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] as [number, number][]) {
      const n = byKey.get((t.q + dq) + "," + (t.r + dr));
      if (n) out.push(n);
    }
    return out;
  };
  const sea = (t: Tile) => t.terrain === "coast" || t.terrain === "ocean";
  const open = (t: Tile) => !["ocean", "coast", "lake"].includes(t.terrain) && t.elev !== "mountain" && t.feature !== "ice";
  const seaDist = new Map<number, number>();
  const queue: Tile[] = [];
  for (const t of tiles) {
    if (!open(t)) continue;
    if (neigh(t).some(sea)) {
      seaDist.set(t.i, 0);
      queue.push(t);
    }
  }
  for (let h = 0; h < queue.length; h++) {
    const t = queue[h];
    const d = seaDist.get(t.i)!;
    for (const n of neigh(t)) {
      if (!open(n) || seaDist.has(n.i)) continue;
      seaDist.set(n.i, d + 1);
      queue.push(n);
    }
  }
  const want = W >= 176 ? 5 : W >= 144 ? 4 : 3;
  const sources = tiles
    .filter((t) => open(t) && (seaDist.get(t.i) ?? 0) >= 7)
    .sort((a, b) => b.height - a.height || a.i - b.i);
  const mouths: Tile[] = [];
  const heads: Tile[] = [];
  let made = 0;
  for (const minLen of [7, 5]) {
    for (const src of sources) {
      if (made >= want) break;
      if (src.navRiver) continue;
      if (heads.some((h) => hexDist(h.q, h.r, src.q, src.r) < 9)) continue;
      const path: Tile[] = [src];
      const seen = new Set<number>([src.i]);
      let cur = src;
      let ok = false;
      for (let steps = 0; steps < 90; steps++) {
        const here = seaDist.get(cur.i) ?? 99;
        if (here === 0) {
          ok = true;
          break;
        }
        if (cur !== src && cur.navRiver) {
          ok = true;
          break;
        }
        let next: Tile | null = null;
        let bestD = here;
        let bestH = Infinity;
        for (const n of neigh(cur)) {
          if (!open(n) || seen.has(n.i)) continue;
          const d = seaDist.get(n.i);
          if (d === undefined || d >= here) continue;
          if (d < bestD || (d === bestD && n.height < bestH)) {
            bestD = d;
            bestH = n.height;
            next = n;
          }
        }
        if (!next) break;
        seen.add(next.i);
        path.push(next);
        cur = next;
      }
      if (!ok || path.length < minLen) continue;
      const mouth = path[path.length - 1];
      if (!mouth.navRiver && mouths.some((m) => hexDist(m.q, m.r, mouth.q, mouth.r) < 6)) continue;
      for (const t of path) t.navRiver = true;
      mouths.push(mouth);
      heads.push(src);
      made += 1;
    }
    if (made >= want) break;
  }
  return made;
}
