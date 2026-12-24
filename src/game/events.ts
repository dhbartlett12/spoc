import { RULES, UNITS } from "./data";
import { hexDist } from "./hex";
import { makeRng } from "./rng";
import { BARB, at, availableTechs, citiesOf, human, neighborsOf, note, playerBy, unitsOf } from "./model";
import type { Game, Player, Tile, Unit } from "./types";

export interface Quest {
  id: string;
  kind: "camp";
  q: number;
  r: number;
  reward: number;
  text: string;
  done: boolean;
}

export interface RuinPick {
  q: number;
  r: number;
  a: "gold" | "map" | "science" | "unit";
  b: "gold" | "map" | "science" | "unit";
  c?: "gold" | "map" | "science" | "unit";
}

function reveal(p: Player, g: Game, tile: Tile, radius: number) {
  for (const t of g.tiles) {
    if (hexDist(t.q, t.r, tile.q, tile.r) <= radius) p.vis[t.i] = 2;
  }
}

function grant(g: Game, p: Player, tile: Tile, kind: "gold" | "map" | "science" | "unit") {
  if (kind === "gold") {
    p.gold += 18;
    note(g, "Ruin reward: +18 gold.", "gold", p.isHuman);
  } else if (kind === "unit") {
    const unit = {
      id: `u${g.nextId++}`,
      kind: "warrior",
      ownerId: p.id,
      q: tile.q,
      r: tile.r,
      hp: 100,
      moves: 0,
      acted: true,
      fortify: 0,
      sleep: false,
      promo: [] as string[],
      embarked: false,
      marched: false,
    };
    const free = !g.units.some((u) => u.q === tile.q && u.r === tile.r);
    if (free) {
      g.units.push(unit);
      note(g, "Ruin reward: a warrior joins you.", "good", p.isHuman);
    } else {
      const spot = neighborsOf(g, tile.q, tile.r).find((n) => n.elev !== "mountain" && n.terrain !== "ocean" && !g.units.some((u) => u.q === n.q && u.r === n.r));
      if (spot) {
        unit.q = spot.q;
        unit.r = spot.r;
        g.units.push(unit);
        note(g, "Ruin reward: a warrior joins you.", "good", p.isHuman);
      } else {
        p.gold += 18;
        note(g, "Ruin reward: +18 gold.", "gold", p.isHuman);
      }
    }
  } else if (kind === "map") {
    reveal(p, g, tile, 3);
    note(g, "Ruin reward: the nearby map is revealed.", "info", p.isHuman);
  } else {
    const tech = availableTechs(p)[0];
    if (tech) {
      p.progress[tech.id] = (p.progress[tech.id] ?? 0) + 12;
      note(g, `Ruin reward: +12 science toward ${tech.name}.`, "info", p.isHuman);
    } else {
      p.gold += 12;
      note(g, "Ruin reward: +12 gold.", "gold", p.isHuman);
    }
  }
}

export function claimSite(g: Game, unit: Unit, tile: Tile) {
  const p = playerBy(g, unit.ownerId);
  if (!p) return;
  if (tile.feature === "ruin") {
    tile.feature = "none";
    if (p.isHuman) {
      g.ruinPick = { q: tile.q, r: tile.r, a: "gold", b: "science", c: "unit" };
      note(g, "Ruin found. Choose a reward.", "info", true);
    } else grant(g, p, tile, "gold");
    return;
  }
  if (tile.feature === "village") {
    tile.feature = "none";
    p.gold += 15;
    note(g, "Village found. +15 gold.", "gold", p.isHuman);
    if (p.isHuman) offerCampQuest(g, p);
  }
}

export function chooseRuin(g: Game, p: Player, which: "a" | "b" | "c") {
  const pick = g.ruinPick;
  if (!pick) return "No ruin reward is waiting.";
  const tile = g.tiles.find((t) => t.q === pick.q && t.r === pick.r);
  g.ruinPick = null;
  dropNotes(g, "Ruin found.");
  if (!tile) return "The ruin is gone.";
  const kind = which === "c" ? (pick.c ?? "unit") : which === "b" ? pick.b : pick.a;
  grant(g, p, tile, kind);
  p.ruinsFound = (p.ruinsFound ?? 0) + 1;
  if (p.ruinsFound === 3 && !p.ruinGoalPaid) {
    p.ruinGoalPaid = true;
    p.gold += 15;
    note(g, "Explore 3 ruins: +15 gold.", "gold", p.isHuman);
  }
  return "Reward taken.";
}

export function offerCampQuest(g: Game, p: Player) {
  if ((g.quests ?? []).some((q) => !q.done)) return;
  const camp = g.camps
    .map((c) => ({ c, d: Math.min(...citiesOf(g, p.id).map((city) => hexDist(city.q, city.r, c.q, c.r)), 99) }))
    .sort((a, b) => a.d - b.d)[0];
  if (!camp || camp.d > 12) return;
  const quest: Quest = {
    id: `q${g.nextId++}`,
    kind: "camp",
    q: camp.c.q,
    r: camp.c.r,
    reward: 40,
    text: `Clear the barbarian camp at ${camp.c.q}, ${camp.c.r} for 40 gold.`,
    done: false,
  };
  g.quests = [...(g.quests ?? []), quest];
  note(g, quest.text, "info", true);
}

export function finishCampQuest(g: Game, p: Player, q: number, r: number) {
  const quest = (g.quests ?? []).find((item) => !item.done && item.q === q && item.r === r);
  if (!quest) return;
  quest.done = true;
  p.gold += quest.reward;
  note(g, `Quest complete. +${quest.reward} gold.`, "good", p.isHuman);
}

export function spawnNearCamp(g: Game) {
  if (g.turn < 6 || g.turn > 15) return;
  for (const p of g.players) {
    if (p.eliminated || p.id === BARB) continue;
    const home = citiesOf(g, p.id)[0];
    if (!home) continue;
    if (g.camps.some((c) => hexDist(c.q, c.r, home.q, home.r) <= 8)) continue;
    const tile = g.tiles.find((t) => {
      const d = hexDist(t.q, t.r, home.q, home.r);
      return d >= 4 && d <= 6 && t.elev !== "mountain" && t.terrain !== "ocean" && t.terrain !== "coast" && t.terrain !== "lake" && !t.ownerId && !g.cities.some((c) => c.q === t.q && c.r === t.r) && !g.camps.some((c) => hexDist(c.q, c.r, t.q, t.r) < 4);
    });
    if (!tile) continue;
    g.camps.push({ id: `camp${g.nextId++}`, q: tile.q, r: tile.r, spawn: 4 });
    if (p.isHuman) {
      p.vis[tile.i] = 2;
      for (const n of g.tiles) {
        if (Math.max(Math.abs(n.q - tile.q), Math.abs(n.r - tile.r), Math.abs(n.q + n.r - tile.q - tile.r)) <= 1) p.vis[n.i] = Math.max(p.vis[n.i] ?? 0, 1);
      }
      note(g, `A barbarian camp is near ${home.name}.`, "war", true);
    }
  }
}

export function offerHerd(g: Game, p: Player) {
  if (!p.isHuman || g.turn < 10 || g.turn % 10 !== 0 || g.herdPick || g.ruinPick) return;
  const cities = citiesOf(g, p.id);
  if (!cities.length) return;
  const rng = makeRng((g.rng || 1) + g.turn * 17);
  g.rng = rng.state();
  if (rng.next() > 0.72) return;
  const city = cities[Math.floor(rng.next() * cities.length)] ?? cities[0];
  g.herdPick = { city: city.name };
  note(g, `A herd is spotted near ${city.name}.`, "info", true);
}

function dropNotes(g: Game, prefix: string) {
  g.log = g.log.filter((line) => !line.text.startsWith(prefix));
}

export function chooseHerd(g: Game, p: Player, hunt: boolean) {
  const pick = g.herdPick;
  g.herdPick = null;
  if (!pick) return "No herd is waiting.";
  dropNotes(g, "A herd is spotted near ");
  if (!hunt) {
    note(g, `The herd near ${pick.city} was left alone.`, "info", true);
    return "The herd was left alone.";
  }
  const city = citiesOf(g, p.id).find((c) => c.name === pick.city) ?? citiesOf(g, p.id)[0];
  if (city) city.foodBox += 20;
  const worker = unitsOf(g, p.id).find((u) => u.kind === "worker");
  if (worker) {
    worker.sleep = true;
    worker.moves = 0;
    g.herdBusyUntil = g.turn + 2;
  }
  note(g, worker ? `Hunters from ${pick.city} brought in 20 food. The worker is busy for 2 turns.` : `Hunters from ${pick.city} brought in 20 food.`, "good", true);
  return "Hunters brought in 20 food.";
}

export function wakeHerdWorkers(g: Game, p: Player) {
  if (!g.herdBusyUntil || g.turn < g.herdBusyUntil) return;
  for (const worker of unitsOf(g, p.id)) {
    if (worker.kind === "worker") worker.sleep = false;
  }
  g.herdBusyUntil = 0;
}

export function autoExplore(g: Game, p: Player) {
  for (const unit of unitsOf(g, p.id)) {
    if (unit.kind !== "scout" || !unit.auto || unit.moves <= 0 || unit.sleep) continue;
    const site = nearestKnownSite(g, p, unit);
    if (site && !(unit.q === site.q && unit.r === site.r)) {
      let steps = 0;
      while (unit.moves > 0 && steps < 6 && !(unit.q === site.q && unit.r === site.r)) {
        steps += 1;
        const before = `${unit.q},${unit.r}`;
        orderExplore(g, unit, site);
        if (`${unit.q},${unit.r}` === before) break;
      }
      if (unit.moves <= 0) continue;
    }
    const goal = nearestFog(g, p, unit);
    if (!goal) {
      unit.auto = false;
      continue;
    }
    let guard = 0;
    while (unit.moves > 0 && guard < 4) {
      guard += 1;
      const next = nearestFog(g, p, unit);
      if (!next) break;
      orderExplore(g, unit, next);
    }
  }
}

function nearestKnownSite(g: Game, p: Player, u: Unit): Tile | null {
  let best: Tile | null = null;
  let bestD = 99;
  for (const t of g.tiles) {
    if (t.feature !== "ruin" && t.feature !== "village") continue;
    if ((p.vis[t.i] ?? 0) < 1) continue;
    const d = hexDist(u.q, u.r, t.q, t.r);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

function nearestFog(g: Game, p: Player, u: Unit): Tile | null {
  let best: Tile | null = null;
  let bestD = 99;
  for (const t of g.tiles) {
    if ((p.vis[t.i] ?? 0) > 0) continue;
    if (t.elev === "mountain" || t.terrain === "ocean") continue;
    const d = hexDist(u.q, u.r, t.q, t.r);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

function orderExplore(g: Game, unit: Unit, goal: Tile) {
  const step = neighborsOf(g, unit.q, unit.r)
    .filter((t) => t.elev !== "mountain" && t.terrain !== "ocean")
    .sort((a, b) => hexDist(a.q, a.r, goal.q, goal.r) - hexDist(b.q, b.r, goal.q, goal.r))[0];
  if (!step || unit.moves <= 0) return;
  unit.q = step.q;
  unit.r = step.r;
  unit.moves = Math.max(0, unit.moves - 1);
  const tile = at(g, unit.q, unit.r);
  if (tile) claimSite(g, unit, tile);
}

export function marchToWar(g: Game, p: Player, foe: Player) {
  const target = citiesOf(g, foe.id)[0];
  if (!target) return;
  for (const unit of unitsOf(g, p.id)) {
    if ((UNITS[unit.kind]?.str ?? 0) <= 0) continue;
    unit.sleep = false;
    unit.fortify = 0;
  }
  note(g, `${foe.stateName || foe.civId}: enemy forces are moving.`, "war", foe.isHuman || p.isHuman);
  void RULES;
}
