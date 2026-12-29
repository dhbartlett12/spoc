import { DIRS, hexDist, hexKey } from "./hex";
import { fortsOf } from "./zoc";
import {
  BLDG_BY,
  BUILDINGS,
  CIV_BY,
  FEATURES,
  IMPROVEMENTS,
  NATURALS,
  PANTHEONS,
  POLICIES,
  POLICY_BY,
  RESOURCES,
  RULES,
  TECH_BY,
  TERRAIN,
  TREES,
  UNITS,
  WONDERS,
  policyCost,
} from "./data";
import { faithMods, realmAdjust } from "./faiths";
import { governmentMods } from "./government";
import { peopleTaxFactor } from "./people";
import { eraBand } from "./eras";
import { goldCut, growthFactor, milFactor, prodFactor, sciFactor, tradeFactor, viceGold } from "./order";
import type {
  City,
  Focus,
  Game,
  Ledger,
  LogLine,
  Mod,
  Part,
  Player,
  QueueItem,
  Stance,
  Tax,
  Tile,
  Unit,
  Yields,
} from "./types";

export const BARB = "barb";

export interface Mods {
  happiness: number;
  culturePerCity: number;
  capitalCulture: number;
  capitalFood: number;
  capitalFaith: number;
  growthPct: number;
  prodPct: number;
  prodPerCity: number;
  milProdPct: number;
  sciencePct: number;
  sciencePerCity: number;
  upkeepPct: number;
  combatFriend: number;
  combatBarb: number;
  meleePct: number;
  tradeGold: number;
  externalTradeGold: number;
  garrisonFree: boolean;
  settlerCostPct: number;
  borderPct: number;
  faithPerCity: number;
  marketHappiness: number;
  shrineFood: number;
  shrineFaith: number;
  libraryMaintFree: boolean;
  workerSpeedPct: number;
  scienceIfTrade: number;
  inflDrift: number;
  tourismFlat: number;
  garrisonStr: number;
  mintMaintFree: boolean;
  tileFoodRes: { res: string[]; n: number }[];
  tileProdImp: { imp: string; n: number }[];
  tileCultureImp: { imp: string; n: number }[];
  tileFoodImp: { imp: string; n: number }[];
  tileCultureFeat: { feat: string; n: number }[];
  tileFaithFeat: { feat: string; n: number }[];
  tileGoldRiver: number;
  luxHappyBonus: number;
  coastalProd: number;
  coastalFood: number;
  coastalHappy: number;
  happySciencePct: number;
  postGold: number;
}

export interface CityReport {
  yields: Yields;
  eat: number;
  surplus: number;
  need: number;
  growTurns: number | null;
  prod: number;
  cost: number;
  prodTurns: number | null;
  strength: number;
  unrest: number;
}

export function blankMods(): Mods {
  return {
    happiness: 0,
    culturePerCity: 0,
    capitalCulture: 0,
    capitalFood: 0,
    capitalFaith: 0,
    growthPct: 0,
    prodPct: 0,
    prodPerCity: 0,
    milProdPct: 0,
    sciencePct: 0,
    sciencePerCity: 0,
    upkeepPct: 0,
    combatFriend: 0,
    combatBarb: 0,
    meleePct: 0,
    tradeGold: 0,
    externalTradeGold: 0,
    garrisonFree: false,
    settlerCostPct: 0,
    borderPct: 0,
    faithPerCity: 0,
    marketHappiness: 0,
    shrineFood: 0,
    shrineFaith: 0,
    libraryMaintFree: false,
    workerSpeedPct: 0,
    scienceIfTrade: 0,
    inflDrift: 0,
    tourismFlat: 0,
    garrisonStr: 0,
    mintMaintFree: false,
    tileFoodRes: [],
    tileProdImp: [],
    tileCultureImp: [],
    tileFoodImp: [],
    tileCultureFeat: [],
    tileFaithFeat: [],
    tileGoldRiver: 0,
    luxHappyBonus: 0,
    coastalProd: 0,
    coastalFood: 0,
    coastalHappy: 0,
    happySciencePct: 0,
    postGold: 0,
  };
}

function addMod(m: Mods, mod: Mod) {
  switch (mod.k) {
    case "happiness": m.happiness += mod.n; break;
    case "culturePerCity": m.culturePerCity += mod.n; break;
    case "capitalCulture": m.capitalCulture += mod.n; break;
    case "capitalFood": m.capitalFood += mod.n; break;
    case "capitalFaith": m.capitalFaith += mod.n; break;
    case "growthPct": m.growthPct += mod.n; break;
    case "prodPct": m.prodPct += mod.n; break;
    case "prodPerCity": m.prodPerCity += mod.n; break;
    case "milProdPct": m.milProdPct += mod.n; break;
    case "sciencePct": m.sciencePct += mod.n; break;
    case "sciencePerCity": m.sciencePerCity += mod.n; break;
    case "upkeepPct": m.upkeepPct += mod.n; break;
    case "combatFriend": m.combatFriend += mod.n; break;
    case "combatBarb": m.combatBarb += mod.n; break;
    case "meleePct": m.meleePct += mod.n; break;
    case "tradeGold": m.tradeGold += mod.n; break;
    case "externalTradeGold": m.externalTradeGold += mod.n; break;
    case "garrisonFree": m.garrisonFree = true; break;
    case "settlerCostPct": m.settlerCostPct += mod.n; break;
    case "borderPct": m.borderPct += mod.n; break;
    case "faithPerCity": m.faithPerCity += mod.n; break;
    case "marketHappiness": m.marketHappiness += mod.n; break;
    case "shrineFood": m.shrineFood += mod.n; break;
    case "shrineFaith": m.shrineFaith += mod.n; break;
    case "libraryMaintFree": m.libraryMaintFree = true; break;
    case "workerSpeedPct": m.workerSpeedPct += mod.n; break;
    case "scienceIfTrade": m.scienceIfTrade += mod.n; break;
    case "inflDrift": m.inflDrift += mod.n; break;
    case "tourismFlat": m.tourismFlat += mod.n; break;
    case "luxHappyBonus": m.luxHappyBonus += mod.n; break;
    case "coastalProd": m.coastalProd += mod.n; break;
    case "coastalFood": m.coastalFood += mod.n; break;
    case "coastalHappy": m.coastalHappy += mod.n; break;
    case "happySciencePct": m.happySciencePct += mod.n; break;
    case "postGold": m.postGold += mod.n; break;
    case "garrisonStr": m.garrisonStr += mod.n; break;
    case "mintMaintFree": m.mintMaintFree = true; break;
    case "tileFoodRes": m.tileFoodRes.push({ res: mod.res, n: mod.n }); break;
    case "tileProdImp": m.tileProdImp.push({ imp: mod.imp, n: mod.n }); break;
    case "tileCultureImp": m.tileCultureImp.push({ imp: mod.imp, n: mod.n }); break;
    case "tileFoodImp": m.tileFoodImp.push({ imp: mod.imp, n: mod.n }); break;
    case "tileCultureFeat": m.tileCultureFeat.push({ feat: mod.feat, n: mod.n }); break;
    case "tileFaithFeat": m.tileFaithFeat.push({ feat: mod.feat, n: mod.n }); break;
    case "tileGoldRiver": m.tileGoldRiver += mod.n; break;
    default: break;
  }
}

export function gatherMods(g: Game, p: Player): Mods {
  const m = blankMods();
  const civ = CIV_BY[p.civId];
  if (civ) for (const mod of civ.mods) addMod(m, mod);
  for (const id of p.policies) {
    const pol = POLICY_BY[id];
    if (pol) for (const mod of pol.mods) addMod(m, mod);
  }
  if (p.pantheon) {
    const pan = PANTHEONS.find((x) => x.id === p.pantheon);
    if (pan) for (const mod of pan.mods) addMod(m, mod);
  }
  if ((p.folk?.propped ?? 0) > 0) {
    m.growthPct -= 0.08;
    m.sciencePct -= 0.08;
  }
  const gov = governmentMods(p);
  m.sciencePct += gov.sciencePct;
  m.prodPct += gov.prodPct;
  m.growthPct += gov.growthPct;
  for (const c of citiesOf(g, p.id)) {
    for (const id of c.buildings) {
      const b = BLDG_BY[id];
      if (!b) continue;
      if (b.mods) for (const mod of b.mods) addMod(m, mod);
      if (b.inflDrift) m.inflDrift += b.inflDrift;
    }
  }
  return m;
}

export function boot(g: Game) {
  g.index = new Map();
  for (const t of g.tiles) g.index.set(hexKey(t.q, t.r), t);
  if (!g.fx) g.fx = [];
}

export function at(g: Game, q: number, r: number): Tile | undefined {
  if (!g.index) boot(g);
  return g.index!.get(hexKey(q, r));
}

export function neighborsOf(g: Game, q: number, r: number): Tile[] {
  const out: Tile[] = [];
  for (const [dq, dr] of DIRS) {
    const t = at(g, q + dq, r + dr);
    if (t) out.push(t);
  }
  return out;
}

export function dist(q1: number, r1: number, q2: number, r2: number): number {
  return hexDist(q1, r1, q2, r2);
}

/** Added to the default note turn. endHumanTurn sets 1 while it runs before g.turn += 1, so those notes show on the turn the player sees next. */
let noteTurnShift = 0;
export function setNoteTurnShift(n: number) {
  noteTurnShift = n;
}

export function note(g: Game, text: string, kind: LogLine["kind"] = "info", toast = false, turn = g.turn + noteTurnShift) {
  const id = `${kind}:${text}:${turn}`;
  if (g.log.some((line) => (line.id ?? `${line.kind}:${line.text}:${line.turn}`) === id)) return;
  g.log.push({ turn, text, kind, toast, id });
  if (g.log.length > 100) g.log.splice(0, g.log.length - 100);
}

export function uid(g: Game): string {
  g.nextId += 1;
  return "e" + g.nextId;
}

export function playerBy(g: Game, id: string): Player | undefined {
  return g.players.find((p) => p.id === id);
}

export function human(g: Game): Player {
  return g.players.find((p) => p.id === g.humanId) ?? g.players[0];
}

export function citiesOf(g: Game, id: string): City[] {
  return g.cities.filter((c) => c.ownerId === id);
}

export function unitsOf(g: Game, id: string): Unit[] {
  return g.units.filter((u) => u.ownerId === id);
}

export function unitsAt(g: Game, q: number, r: number): Unit[] {
  return g.units.filter((u) => u.q === q && u.r === r);
}

export function cityAt(g: Game, q: number, r: number): City | undefined {
  return g.cities.find((c) => c.q === q && c.r === r);
}

export function isWater(tile: Tile): boolean {
  return !!TERRAIN[tile.terrain]?.water;
}

/** Navigable river tile: a wide river channel on land that ships can travel. */
export function isNavigableRiver(tile: Tile): boolean {
  return !!tile.navRiver && !isWater(tile);
}

/** Fresh water on or beside a tile: navigable river, fresh-water river edge, lake, or oasis. */
export function hasFreshWater(g: Game, tile: Tile): boolean {
  const wet = (t: Tile) => !!t.navRiver || !!t.riverEdges || t.terrain === "lake" || t.feature === "oasis";
  if (wet(tile)) return true;
  return neighborsOf(g, tile.q, tile.r).some((n) => n.terrain === "lake" || n.feature === "oasis");
}

/** Tiles a ship can sail: ocean, coast, or a navigable river. */
export function isNavalPassable(tile: Tile): boolean {
  return tile.terrain === "ocean" || tile.terrain === "coast" || isNavigableRiver(tile);
}

export function isCoastalCity(g: Game, city: City): boolean {
  return neighborsOf(g, city.q, city.r).some((t) => t.terrain === "coast" || t.terrain === "ocean");
}

/** River port: on or beside a navigable river. */
export function isRiverPort(g: Game, city: City): boolean {
  const center = at(g, city.q, city.r);
  if (center && isNavigableRiver(center)) return true;
  return neighborsOf(g, city.q, city.r).some((t) => isNavigableRiver(t));
}

/** Port city: coastal, or a river port on a navigable river. Can build ships. */
export function isPortCity(g: Game, city: City): boolean {
  return isCoastalCity(g, city) || isRiverPort(g, city);
}

export function isLand(tile: Tile): boolean {
  return !!TERRAIN[tile.terrain]?.passLand && tile.elev !== "mountain" && tile.feature !== "ice";
}

export function isMil(unit: Unit): boolean {
  const d = UNITS[unit.kind];
  return !!d && d.cls !== "civilian";
}

export function isHostile(g: Game, a: string, b: string): boolean {
  if (a === b) return false;
  if (a === BARB || b === BARB) return true;
  const pa = playerBy(g, a);
  return !!pa && pa.warWith.includes(b);
}

export function hasTech(p: Player, id: string): boolean {
  return p.techs.includes(id);
}

export function revealed(p: Player | null, resId: string): boolean {
  const reveal = RESOURCES[resId]?.reveal;
  if (reveal) return !!p && p.techs.includes(reveal);
  return true;
}

/** Happiness below 0: -2% production and gold per point (BNW). */
export function unhappyFactor(g: Game, p: Player): number {
  const h = happiness(g, p).total;
  return h < 0 ? Math.max(0.2, 1 - 0.02 * -h) : 1;
}

/** Happiness at or below -10: very unhappy. */
export function veryUnhappy(g: Game, p: Player): boolean {
  return happiness(g, p).total <= RULES.revoltAt;
}

export function goldenNeed(p: Player): number {
  return Math.round(RULES.goldenNeed * Math.pow(1.5, p.goldenCount ?? 0));
}

function improvedBy(tile: Tile, res: { imp: string; impAlt?: string }): boolean {
  return tile.improvement === res.imp || (!!res.impAlt && tile.improvement === res.impAlt);
}

export function capitalOf(g: Game, p: Player): City | undefined {
  return g.cities.find((c) => c.id === p.capitalId) ?? citiesOf(g, p.id).find((c) => c.capital);
}

export function garrison(g: Game, city: City): Unit | undefined {
  return g.units.find((u) => u.q === city.q && u.r === city.r && u.ownerId === city.ownerId && isMil(u));
}

function zy(): Yields {
  return { food: 0, prod: 0, gold: 0, sci: 0, cul: 0, faith: 0, tour: 0 };
}

export function tileYield(g: Game, p: Player | null, tile: Tile, mods: Mods, center = false): Yields {
  const y = zy();
  if (tile.elev === "mountain" || tile.feature === "ice") return y;
  const ter = TERRAIN[tile.terrain];
  if (!ter) return y;
  y.food += ter.food;
  y.prod += ter.prod;
  y.gold += ter.gold;
  // Hills give 2 production in total: plains hills are 1F 2P, not 1F 3P.
  if (tile.elev === "hill" && !ter.water) y.prod = Math.max(y.prod, 2);
  if (tile.feature && tile.feature !== "none" && FEATURES[tile.feature]) {
    const f = FEATURES[tile.feature];
    y.food += f.food;
    y.prod += f.prod;
    y.gold += f.gold;
  }
  // Rivers give fresh water, not gold (Civ 5). River Rites still adds gold through tileGoldRiver.
  if (tile.resource && revealed(p, tile.resource)) {
    const res = RESOURCES[tile.resource];
    if (res) {
      y.food += res.food;
      y.prod += res.prod;
      y.gold += res.gold;
    }
  }
  if (tile.improvement && !tile.pillaged && IMPROVEMENTS[tile.improvement]) {
    const imp = IMPROVEMENTS[tile.improvement];
    y.food += imp.food;
    y.prod += imp.prod;
    y.gold += imp.gold;
  }
  if (tile.natural && NATURALS[tile.natural]) {
    const n = NATURALS[tile.natural];
    y.food += n.food;
    y.prod += n.prod;
    y.gold += n.gold;
    y.cul += n.cul;
    y.faith += n.faith;
  }
  if (p) {
    if (tile.resource) {
      for (const t of mods.tileFoodRes) if (t.res.includes(tile.resource)) y.food += t.n;
    }
    if (tile.improvement && !tile.pillaged) {
      for (const t of mods.tileProdImp) if (t.imp === tile.improvement) y.prod += t.n;
      for (const t of mods.tileCultureImp) if (t.imp === tile.improvement) y.cul += t.n;
      for (const t of mods.tileFoodImp) if (t.imp === tile.improvement) y.food += t.n;
    }
    if (tile.feature) {
      for (const t of mods.tileCultureFeat) if (t.feat === tile.feature) y.cul += t.n;
      for (const t of mods.tileFaithFeat) if (t.feat === tile.feature) y.faith += t.n;
    }
    if ((tile.riverEdges || isNavigableRiver(tile)) && !ter.water) y.gold += mods.tileGoldRiver;
  }
  if (p && tile.improvement && !tile.pillaged) {
    const imp = tile.improvement;
    const farm = imp === "farm" || imp === "irrigation";
    if (farm && hasTech(p, "civilService") && hasFreshWater(g, tile)) y.food += 1;
    if (hasTech(p, "fertilizer")) {
      if (farm && !hasFreshWater(g, tile)) y.food += 1;
      if (imp === "plantation") y.food += 1;
    }
    if ((imp === "mine" || imp === "quarry") && hasTech(p, "chemistry")) y.prod += 1;
    if (imp === "post" && hasTech(p, "economics")) y.gold += 1;
    if (imp === "post" && mods.postGold) y.gold += mods.postGold;
    if (imp === "lumber" && hasTech(p, "scientificTheory")) y.prod += 1;
  }
  // Golden Age: +1 gold on worked tiles that already give gold.
  if (p && (p.goldenLeft ?? 0) > 0 && y.gold > 0) y.gold += 1;
  y.food = Math.max(0, y.food);
  y.prod = Math.max(0, y.prod);
  if (center && !ter.water) {
    y.food = Math.max(2, y.food);
    y.prod = Math.max(1, y.prod);
  }
  return y;
}

/** Tech yield bonuses on this tile, for tooltips. */
export function tileTechNotes(g: Game, p: Player | null, tile: Tile): string[] {
  const out: string[] = [];
  if (!p || !tile.improvement || tile.pillaged) return out;
  const imp = tile.improvement;
  const farm = imp === "farm" || imp === "irrigation";
  if (farm && hasTech(p, "civilService") && hasFreshWater(g, tile)) out.push("Civil Service +1 food ↑");
  if (hasTech(p, "fertilizer") && farm && !hasFreshWater(g, tile)) out.push("Fertilizer +1 food ↑");
  if (hasTech(p, "fertilizer") && imp === "plantation") out.push("Fertilizer +1 food ↑");
  if ((imp === "mine" || imp === "quarry") && hasTech(p, "chemistry")) out.push("Chemistry +1 production ↑");
  if (imp === "post" && hasTech(p, "economics")) out.push("Economics +1 gold ↑");
  if (imp === "lumber" && hasTech(p, "scientificTheory")) out.push("Scientific Theory +1 production ↑");
  return out;
}

export function addY(a: Yields, b: Yields) {
  a.food += b.food;
  a.prod += b.prod;
  a.gold += b.gold;
  a.sci += b.sci;
  a.cul += b.cul;
  a.faith += b.faith;
  a.tour += b.tour;
}

function workable(tile: Tile): boolean {
  if (tile.elev === "mountain" || tile.feature === "ice") return false;
  if (tile.terrain === "ocean") return false;
  return true;
}

export function avoidsGrowth(p: Player, city: City): boolean {
  return !p.isHuman && p.id !== BARB && !!city.avoidGrowth && city.avoidGrowth === p.id && city.ownerId === p.id;
}

/** Work production and gold tiles while feeding the city. Does not change the city's locked tiles or focus. */
function assignAvoidGrowth(g: Game, p: Player, city: City, m: Mods) {
  const candidates = g.tiles.filter((t) => t.cityId === city.id && !(t.q === city.q && t.r === city.r) && workable(t));
  const ids = new Set(candidates.map((t) => t.i));
  city.locks = city.locks.filter((i) => ids.has(i));
  const needGold = p.debt > 0 || p.gold < 40;
  const ys = new Map(candidates.map((t) => [t.i, tileYield(g, p, t, m)]));
  const value = (i: number) => {
    const y = ys.get(i)!;
    return y.prod * 2 + y.gold * (needGold ? 2.4 : 1.6) + y.sci * 0.7 + y.cul * 0.4 + y.faith * 0.2;
  };
  const food = (i: number) => ys.get(i)!.food;
  const slots = Math.max(0, city.pop);
  const chosen = city.locks.slice(0, slots);
  const fixed = new Set(chosen);
  const ranked = candidates.filter((t) => !fixed.has(t.i)).map((t) => t.i)
    .sort((a, b) => value(b) - value(a) || food(a) - food(b));
  chosen.push(...ranked.slice(0, slots - chosen.length));

  const eat = city.pop * RULES.popEat;
  const total = () => {
    city.worked = chosen;
    return cityNumbers(g, p, city, m).food;
  };
  let current = total();
  let guard = slots * 2 + 4;
  while (current < eat && guard-- > 0) {
    let best: { slot: number; add: number; score: number } | null = null;
    const used = new Set(chosen);
    for (let slot = 0; slot < chosen.length; slot++) {
      const drop = chosen[slot];
      if (fixed.has(drop)) continue;
      for (const add of ranked) {
        if (used.has(add) || food(add) <= food(drop)) continue;
        const gain = food(add) - food(drop);
        const loss = value(drop) - value(add);
        // Prefer a single swap that feeds the city; otherwise gain as much food as possible per lost yield.
        const enough = current + gain >= eat;
        const score = enough ? 1000 - loss - gain * 0.05 : loss / gain * -1;
        if (!best || score > best.score) best = { slot, add, score };
      }
    }
    if (!best) break;
    chosen[best.slot] = best.add;
    const next = total();
    current = next;
  }
  if (current < eat) {
    // Still short of food; fall back to the most food-producing tiles available.
    const most = ranked.slice().sort((a, b) => food(b) - food(a) || value(b) - value(a));
    city.worked = [...city.locks.slice(0, slots), ...most.slice(0, slots - fixed.size)];
    if (cityNumbers(g, p, city, m).food < current) city.worked = chosen;
    return;
  }
  city.worked = chosen;
}

export function assign(g: Game, city: City, mods?: Mods) {
  const p = playerBy(g, city.ownerId);
  if (!p) {
    city.worked = [];
    return;
  }
  const m = mods ?? gatherMods(g, p);
  if (city.avoidGrowth) {
    if (avoidsGrowth(p, city)) {
      assignAvoidGrowth(g, p, city, m);
      return;
    }
    // The city was captured or transferred. Do not carry AI growth control to its new owner.
    delete city.avoidGrowth;
  }
  const candidates = g.tiles.filter((t) => t.cityId === city.id && !(t.q === city.q && t.r === city.r) && workable(t));
  const ids = new Set(candidates.map((t) => t.i));
  city.locks = city.locks.filter((i) => ids.has(i));
  const chosen: number[] = [];
  let slots = city.pop;
  for (const i of city.locks) {
    if (slots <= 0) break;
    chosen.push(i);
    slots -= 1;
  }
  const rest = candidates
    .filter((t) => !chosen.includes(t.i))
    .map((t) => ({ t, y: tileYield(g, p, t, m), s: 0 }))
    .map((row) => ({ ...row, s: scoreTile(row.y, city.focus) }))
    .sort((a, b) => b.s - a.s);
  for (const row of rest) {
    if (slots <= 0) break;
    chosen.push(row.t.i);
    slots -= 1;
  }
  const eat = city.pop * RULES.popEat;
  const center = at(g, city.q, city.r);
  const foodNow = () => {
    let f = center ? tileYield(g, p, center, m, true).food : 0;
    for (const i of chosen) f += tileYield(g, p, g.tiles[i], m).food;
    return f;
  };
  if (city.focus === "balance" || city.focus === "food") {
    let guard = 6;
    while (guard-- > 0 && foodNow() < eat) {
      const unlocked = chosen.filter((i) => !city.locks.includes(i));
      if (!unlocked.length) break;
      let drop = unlocked[0];
      let dropFood = tileYield(g, p, g.tiles[drop], m).food;
      for (const i of unlocked) {
        const f = tileYield(g, p, g.tiles[i], m).food;
        if (f < dropFood) {
          drop = i;
          dropFood = f;
        }
      }
      let best: Tile | null = null;
      let bestFood = dropFood;
      for (const t of candidates) {
        if (chosen.includes(t.i)) continue;
        const f = tileYield(g, p, t, m).food;
        if (f > bestFood) {
          best = t;
          bestFood = f;
        }
      }
      if (!best) break;
      const idx = chosen.indexOf(drop);
      chosen[idx] = best.i;
    }
  }
  city.worked = chosen;
}

function scoreTile(y: Yields, focus: Focus): number {
  if (focus === "food") return y.food * 4 + y.prod + y.gold + y.sci + y.cul;
  if (focus === "prod") return y.food + y.prod * 4 + y.gold + y.sci;
  if (focus === "gold") return y.food + y.prod + y.gold * 4;
  return y.food * 1.7 + y.prod * 1.55 + y.gold * 1.25 + y.sci * 1.3 + y.cul + y.faith * 0.5;
}

function cityHasOwnRoute(g: Game, city: City): boolean {
  return g.routes.some((r) => r.left > 0 && r.ownerId === city.ownerId && (r.fromId === city.id || r.toId === city.id));
}

export function cityNumbers(g: Game, p: Player, city: City, mods: Mods): Yields {
  const y = zy();
  const center = at(g, city.q, city.r);
  if (center) addY(y, tileYield(g, p, center, mods, true));
  for (const i of city.worked) {
    const t = g.tiles[i];
    if (t) addY(y, tileYield(g, p, t, mods));
  }
  if (city.capital) {
    y.gold += 3;
    y.sci += 2;
    y.cul += 1;
    y.prod += 1;
    y.food += mods.capitalFood;
    y.faith += mods.capitalFaith;
    y.cul += mods.capitalCulture;
  }
  y.prod += mods.prodPerCity;
  y.cul += mods.culturePerCity;
  y.faith += mods.faithPerCity;
  y.sci += mods.sciencePerCity;
  let prodPct = mods.prodPct;
  let goldPct = 0;
  let sciPct = 0;
  if (isCoastalOrPort(g, city)) {
    y.prod += mods.coastalProd;
    y.food += mods.coastalFood;
  }
  const seenRes = new Set<string>();
  if (center?.resource) seenRes.add(center.resource);
  for (const i of city.worked) {
    const r = g.tiles[i]?.resource;
    if (r) seenRes.add(r);
  }
  for (const id of city.buildings) {
    const b = BLDG_BY[id];
    if (!b) continue;
    if (b.river && !(center && (center.riverEdges || isNavigableRiver(center)))) continue;
    y.food += b.food ?? 0;
    y.prod += b.prod ?? 0;
    y.gold += b.gold ?? 0;
    y.sci += b.sci ?? 0;
    y.cul += b.cul ?? 0;
    y.faith += b.faith ?? 0;
    y.tour += b.tour ?? 0;
    if (b.sciPer2) y.sci += b.sciPer2 * Math.floor(city.pop / 2);
    if (b.sciPct) sciPct += b.sciPct;
    if (b.prodPct) prodPct += b.prodPct;
    if (b.goldPct) goldPct += b.goldPct;
    if (b.resFood && b.resFood.some((r) => seenRes.has(r))) y.food += 1;
    if (b.seaFood) {
      const waters = [center, ...city.worked.map((i) => g.tiles[i])].filter((t): t is Tile => !!t && isWater(t));
      y.food += waters.length * b.seaFood;
    }
    if (b.wonder) y.tour += 2;
  }
  if (city.buildings.includes("shrine")) {
    y.faith += mods.shrineFaith;
    y.food += mods.shrineFood;
  }
  for (const r of g.routes) {
    if (r.left > 0 && r.toId === city.id) {
      y.food += r.food;
      y.prod += r.prod;
    }
  }
  if (mods.scienceIfTrade && cityHasOwnRoute(g, city)) y.sci += mods.scienceIfTrade;
  if (!city.capital && CIV_BY[p.civId]?.traits.some((t) => t.id === "frontier")) {
    const cap = capitalOf(g, p);
    if (cap && dist(city.q, city.r, cap.q, cap.r) >= 6) y.food += garrison(g, city) ? 2 : -1;
  }
  y.prod = Math.round(y.prod * (1 + prodPct));
  y.gold = Math.round(y.gold * (1 + goldPct));
  if (sciPct) y.sci = Math.round(y.sci * (1 + sciPct));
  return y;
}

export function luxuryCopies(g: Game, p: Player): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const t of g.tiles) {
    if (t.ownerId !== p.id || !t.resource || t.pillaged) continue;
    const res = RESOURCES[t.resource];
    if (!res || res.kind !== "luxury" || !revealed(p, res.id)) continue;
    if (!improvedBy(t, res)) continue;
    counts[res.id] = (counts[res.id] ?? 0) + 1;
  }
  for (const d of p.luxDeals) {
    if (d.turns <= 0) continue;
    counts[d.res] = (counts[d.res] ?? 0) + (d.dir === "get" ? 1 : -1);
  }
  return counts;
}

export function strategicCopies(g: Game, p: Player, resId: string): number {
  let n = 0;
  for (const t of g.tiles) {
    if (t.ownerId !== p.id || t.resource !== resId || t.pillaged) continue;
    const res = RESOURCES[resId];
    if (!res || !revealed(p, resId)) continue;
    if (improvedBy(t, res)) n += 1;
  }
  return n;
}

/** Civ 5 strategic model: each improved copy supports 1 unit. */
export function supplyOf(g: Game, p: Player, resId: string): number {
  return strategicCopies(g, p, resId);
}

export function usedSupply(g: Game, p: Player, resId: string): number {
  return unitsOf(g, p.id).filter((u) => UNITS[u.kind]?.need === resId).length;
}

export function happiness(g: Game, p: Player, tax: Tax = p.tax): { total: number; parts: Part[] } {
  const mods = gatherMods(g, p);
  const parts: Part[] = [];
  const push = (label: string, value: number) => {
    if (value !== 0) parts.push({ label, value });
  };
  push("Legitimacy", RULES.baseOrder);
  const cities = citiesOf(g, p.id);
  let people = 0;
  let buildings = 0;
  let occupy = 0;
  for (const c of cities) {
    people += c.pop;
    push(c.capital ? "Court" : c.name, c.capital ? -RULES.capitalUnhappy : -RULES.cityUnhappy);
    const hasCourthouse = c.buildings.some((id) => BLDG_BY[id]?.removeOccupy);
    if (c.occupied > 0 && c.founderId !== p.id && !hasCourthouse) occupy += 1;
    for (const id of c.buildings) {
      const b = BLDG_BY[id];
      if (b?.happy) buildings += b.happy;
      if (id === "market") buildings += mods.marketHappiness;
    }
  }
  push("People", -people * RULES.popUnhappy);
  push("Public works", buildings);
  if (occupy) push("Occupation", -occupy * RULES.occupyHappy);
  const lux = luxuryCopies(g, p);
  const perLux = RULES.luxHappy + mods.luxHappyBonus;
  for (const [id, n] of Object.entries(lux)) {
    if (n > 0) push(RESOURCES[id]?.name ?? id, perLux);
  }
  if (mods.coastalHappy) {
    const ports = cities.filter((c) => isCoastalOrPort(g, c)).length;
    if (ports) push("Maritime cities", ports * mods.coastalHappy);
  }
  let wondersHappy = 0;
  for (const t of g.tiles) {
    if (t.ownerId === p.id && t.natural && NATURALS[t.natural]) wondersHappy += NATURALS[t.natural].happy;
  }
  push("Landmarks", wondersHappy);
  push("Laws", mods.happiness);
  if (tax === "tithe") push("Tithe", 3);
  if (tax === "levy") push("Levy", -4);
  if (p.inflation >= 35) push("Price panic", -5);
  else if (p.inflation >= 20) push("Rising prices", -2);
  if (p.austerity > 0) push("Default", -6);
  if (p.reform > 0) push("Reform", RULES.reformHappy);
  let wear = 0;
  for (const id of p.warWith) wear += Math.floor((p.warTurns[id] ?? 0) / RULES.warWearEvery);
  push("War weariness", -wear);
  const total = parts.reduce((s, x) => s + x.value, 0);
  if (typeof p.debugHappiness === "number") return { total: p.debugHappiness, parts: [...parts, { label: "Debug override", value: p.debugHappiness - total }] };
  return { total, parts };
}

function connected(g: Game, p: Player, city: City): boolean {
  const cap = capitalOf(g, p);
  if (!cap || cap.id === city.id) return false;
  const seen = new Set<number>();
  const q: Tile[] = [];
  const start = at(g, cap.q, cap.r);
  if (!start) return false;
  q.push(start);
  seen.add(start.i);
  while (q.length) {
    const t = q.pop()!;
    if (t.q === city.q && t.r === city.r) return true;
    for (const n of neighborsOf(g, t.q, t.r)) {
      if (seen.has(n.i) || n.ownerId !== p.id) continue;
      const hub = !!cityAt(g, n.q, n.r);
      if (n.road || hub) {
        seen.add(n.i);
        q.push(n);
      }
    }
  }
  return false;
}

export function surplusOf(food: number, pop: number, p: Player, mods: Mods, _unrest: number, tax: Tax, stance: Stance, riot = false, city?: City, happy: number | null = null): number {
  const eat = pop * RULES.popEat;
  if (food < eat) return food - eat;
  if (city && avoidsGrowth(p, city)) return 0;
  let s = food - eat;
  if (s > 0) {
    if (happy !== null && happy <= RULES.revoltAt) return 0;
    if (tax === "tithe") s *= 1.1;
    if (tax === "levy") s *= 0.75;
    if (stance === "open" && p.inflation < 35) s *= 1.1;
    if (mods.growthPct) s *= 1 + mods.growthPct;
    s *= growthFactor(p, riot);
    s *= realmAdjust(p, city ? { capital: city.capital, buildings: city.buildings } : undefined).growth * faithMods(p).growth;
    if (p.order.unrest > 72) s *= 0.35;
  }
  return Math.round(s);
}

export function prodMod(p: Player, mods: Mods, _unrest: number, stance: Stance, item: QueueItem | null, city: City): number {
  let m = prodFactor(p, city) * realmAdjust(p, city).prod * faithMods(p).prod;
  if (stance === "hard") m *= 0.9;
  if (stance === "open") m *= p.inflation > 35 ? 1.05 : 1.15;
  if (p.austerity > 0) m *= 0.9;
  if (item && item.kind === "unit" && UNITS[item.id] && UNITS[item.id].cls !== "civilian") {
    m *= 1 + mods.milProdPct;
    if (p.tax === "levy") m *= 1.15;
    const barracks = BUILDINGS.find((b) => b.id === "barracks");
    if (city.buildings.includes("barracks") && barracks?.milProd) m *= 1 + barracks.milProd;
    if (UNITS[item.id].cls === "mounted") {
      let mp = 0;
      for (const bid of city.buildings) mp += BLDG_BY[bid]?.mountedProd ?? 0;
      if (mp) m *= 1 + mp;
    }
    m *= realmAdjust(p, city).mil * faithMods(p).mil;
  }
  return m;
}

export function itemCost(g: Game, p: Player, item: QueueItem): number {
  if (item.kind === "unit") {
    const u = UNITS[item.id];
    if (!u) return 9999;
    let c = u.cost;
    if (item.id === "settler") c = Math.round(c * (1 + gatherMods(g, p).settlerCostPct) * realmAdjust(p).settler);
    if (item.id === "settler" && citiesOf(g, p.id).length < 2) c = Math.min(c, 36);
    if (item.id === "worker" && !unitsOf(g, p.id).some((u) => u.kind === "worker")) c = Math.min(c, 16);
    if (item.id === "warrior" && unitsOf(g, p.id).filter((u) => u.kind === "warrior").length < 2) c = Math.min(c, 22);
    return Math.max(14, c);
  }
  const b = BLDG_BY[item.id];
  if (!b) return 9999;
  if ((item.id === "monument" || item.id === "shrine") && !citiesOf(g, p.id).some((c) => c.buildings.includes(item.id))) {
    return Math.min(b.cost, item.id === "monument" ? 22 : 18);
  }
  return b.cost;
}

export function goldCost(g: Game, p: Player, item: QueueItem): number {
  const base = itemCost(g, p, item);
  let m = 2.7 * (1 + p.inflation / 95);
  if (p.stance === "open") m *= 0.9;
  if (p.stance === "hard") m *= 1.08;
  return Math.max(30, Math.round(base * m));
}

export function prodGain(raw: number, mult: number): number {
  if (raw <= 0) return 0;
  return Math.max(1, Math.round(raw * mult));
}

export function cityReport(g: Game, p: Player, city: City): CityReport {
  const mods = gatherMods(g, p);
  assign(g, city, mods);
  const yields = cityNumbers(g, p, city, mods);
  const eat = city.pop * RULES.popEat;
  const surplus = surplusOf(yields.food, city.pop, p, mods, p.order.unrest, p.tax, p.stance, city.riot > 0, city, happiness(g, p).total);
  const need = popNeed(city.pop);
  let growTurns: number | null = null;
  if (surplus > 0 && city.pop < RULES.popCap && city.riot <= 0) {
    let box = city.foodBox;
    growTurns = 0;
    while (box < need && growTurns < 60) {
      box += surplus;
      growTurns += 1;
    }
  }
  const item = city.queue[0] ?? null;
  let mult = prodMod(p, mods, p.order.unrest, p.stance, item, city);
  mult *= unhappyFactor(g, p);
  if ((p.goldenLeft ?? 0) > 0) mult *= 1 + RULES.goldenMod;
  const prod = item ? prodGain(yields.prod, mult) : 0;
  const cost = item ? itemCost(g, p, item) : 0;
  let prodTurns: number | null = null;
  if (item && prod > 0) prodTurns = Math.max(1, Math.ceil((cost - city.prodBox) / prod));
  const strength = cityStrength(g, city);
  return { yields, eat, surplus, need, growTurns, prod, cost, prodTurns, strength, unrest: p.order.unrest };
}

export function isCoastalOrPort(g: Game, city: City): boolean {
  return neighborsOf(g, city.q, city.r).some((n) => n.terrain === "coast" || n.terrain === "ocean") || isRiverPort(g, city);
}

const ERA_ORDER = ["ancient", "classical", "medieval", "renaissance", "industrial", "modern", "thesis"] as const;

/** Highest era reached by turn arc or researched techs. */
export function playerEra(g: Game, p: Player): string {
  const turnEraId = eraBand(g.turn).id;
  let best = Math.max(0, ERA_ORDER.indexOf(turnEraId as typeof ERA_ORDER[number]));
  for (const tid of p.techs) {
    const e = TECH_BY[tid]?.era;
    if (!e) continue;
    const idx = ERA_ORDER.indexOf(e as typeof ERA_ORDER[number]);
    if (idx > best) best = idx;
  }
  return ERA_ORDER[best] ?? "ancient";
}

/** Reason a policy tree is locked, or null if open to adopt. */
export function treeLockReason(g: Game, p: Player, treeId: string): string | null {
  if (p.regime?.locked?.includes(treeId)) return p.regime.name + " has locked this creed.";
  const tree = TREES.find((t) => t.id === treeId);
  if (tree?.minEra) {
    const have = ERA_ORDER.indexOf(playerEra(g, p) as typeof ERA_ORDER[number]);
    const need = ERA_ORDER.indexOf(tree.minEra);
    if (have < need) {
      const label = tree.minEra[0].toUpperCase() + tree.minEra.slice(1);
      return "Requires " + label + " era.";
    }
  }
  if (treeId === "rationalism") {
    const uni = p.order?.institutions.find((i) => i.id === "university");
    if (uni?.founded && uni.attitude < -35 && uni.power > 30) return "Blocked by a hostile university.";
  }
  return null;
}

/** Gold cost to upgrade a unit to its next tier. */
export function upgradeCost(curKind: string, nextKind: string): number {
  const cur = UNITS[curKind];
  const next = UNITS[nextKind];
  if (!cur || !next) return 0;
  return 10 + Math.max(0, next.cost - cur.cost) * 2;
}

/** Reason a unit cannot upgrade right now, or null if ready. */
export function upgradeReason(g: Game, p: Player, u: Unit): string | null {
  const cur = UNITS[u.kind];
  if (!cur?.upgradeTo) return "No upgrade available.";
  const next = UNITS[cur.upgradeTo];
  if (!next) return "No upgrade available.";
  if (u.moves < 1) return "No moves left this turn.";
  const tile = at(g, u.q, u.r);
  if (!tile || tile.ownerId !== p.id) return "Must be in friendly territory.";
  if (next.tech && !hasTech(p, next.tech)) return "Requires " + (TECH_BY[next.tech]?.name ?? next.tech) + ".";
  if (next.need && next.need !== cur.need) {
    if (usedSupply(g, p, next.need) + 1 > supplyOf(g, p, next.need)) {
      return "Requires " + (RESOURCES[next.need]?.name ?? next.need) + ".";
    }
  }
  const cost = upgradeCost(cur.id, next.id);
  if (p.gold < cost) return "Requires " + cost + " gold.";
  return null;
}

export function cityStrength(g: Game, city: City): number {
  let bldgStr = 0;
  for (const id of city.buildings) bldgStr += BLDG_BY[id]?.cityStr ?? 0;
  if (city.ownerId === BARB) {
    return 10 + city.pop * 2 + bldgStr;
  }
  const p = playerBy(g, city.ownerId);
  const mods = p ? gatherMods(g, p) : blankMods();
  let s = 8 + city.pop * 2 + bldgStr;
  const gar = garrison(g, city);
  if (gar) {
    const d = UNITS[gar.kind];
    s += Math.round((d?.str ?? 0) * 0.45);
    s += mods.garrisonStr;
  }
  if (city.riot > 0) s *= 0.7;
  if (p) s *= milFactor(p);
  return Math.max(6, Math.round(s));
}

export function roadBill(g: Game, p: Player): number {
  return Math.floor(g.tiles.filter((t) => t.ownerId === p.id && t.road).length / 4);
}

export function fortToll(g: Game, p: Player): { pay: number; gain: number } {
  let pay = 0;
  let gain = 0;
  for (const route of g.routes) {
    if (route.left <= 0) continue;
    const from = g.cities.find((c) => c.id === route.fromId);
    const to = g.cities.find((c) => c.id === route.toId);
    if (!from || !to) continue;
    const ownerId = route.ownerId;
    for (const fort of fortsOf(g)) {
      if (fort.ownerId === ownerId) continue;
      const near = hexDist(fort.q, fort.r, from.q, from.r) <= fort.radius + 2 || hexDist(fort.q, fort.r, to.q, to.r) <= fort.radius + 2;
      if (!near) continue;
      const owner = g.players.find((o) => o.id === fort.ownerId);
      if (!owner || owner.warWith.includes(ownerId)) continue;
      if (ownerId === p.id) pay += 1;
      if (fort.ownerId === p.id) gain += 1;
    }
  }
  return { pay, gain };
}

export function courtBill(g: Game, p: Player): number {
  const cities = citiesOf(g, p.id);
  const pop = cities.reduce((s, c) => s + c.pop, 0);
  const era = g.turn >= 261 ? 4 : g.turn >= 216 ? 3 : g.turn >= 171 ? 2 : g.turn >= 121 ? 2 : 1;
  const bodies = (p as Player & { mind?: { bodies: { funded: number }[] } }).mind?.bodies ?? [];
  return Math.round(cities.length * era + pop * (g.turn >= 171 ? 0.12 : 0.06) + bodies.filter((b) => b.funded > 0).length + Math.max(0, p.gold - 420) * 0.08);
}

export function forecast(g: Game, p: Player, tax: Tax = p.tax, stance: Stance = p.stance): Ledger {
  const mods = gatherMods(g, p);
  const cities = citiesOf(g, p.id);
  for (const c of cities) assign(g, c, mods);
  let science = cities.length ? 2 : 0;
  let culture = 0;
  let faith = 0;
  let tourism = mods.tourismFlat;
  let cityGold = 0;
  for (const c of cities) {
    const y = cityNumbers(g, p, c, mods);
    science += c.pop + y.sci;
    culture += y.cul;
    faith += y.faith;
    tourism += y.tour;
    cityGold += y.gold;
  }
  let tradeGold = 0;
  let routeSci = 0;
  let routeTour = 0;
  for (const r of g.routes) {
    if (r.ownerId !== p.id || r.left <= 0) continue;
    let gld = r.baseGold + mods.tradeGold;
    if (r.baseGold > 0) gld += mods.externalTradeGold;
    if (!r.sea && p.techs.includes("wheel")) gld += 1;
    if (tax === "tithe") gld += 1;
    if (tax === "levy") gld -= 1;
    if (stance === "hard") gld = Math.round(gld * 1.2);
    if (stance === "open") gld = Math.round(gld * 0.9);
    gld = Math.round(gld * tradeFactor(p));
    const rf = g.cities.find((c) => c.id === r.fromId);
    const rt = g.cities.find((c) => c.id === r.toId);
    if (gld > 0 && ((rf && isRiverPort(g, rf)) || (rt && isRiverPort(g, rt)))) gld = Math.round(gld * 1.25);
    tradeGold += Math.max(0, gld);
    routeSci += r.science;
    routeTour += r.tourism;
  }
  science += routeSci;
  tourism += routeTour;
  let connGold = 0;
  for (const c of cities) if (connected(g, p, c)) connGold += 1 + Math.floor(c.pop / 2);

  const happySci = mods.happySciencePct && happiness(g, p, tax).total >= 0 ? mods.happySciencePct : 0;
  science = Math.round(science * (1 + mods.sciencePct + happySci) * sciFactor(p) * faithMods(p).science * realmAdjust(p).science);
  const uni = p.order.institutions.find((i) => i.id === "university");
  if (uni?.founded && uni.attitude < -35 && uni.power > 30) science = Math.round(science * 0.82);
  if (uni?.founded && uni.attitude > 18 && uni.health > 45) science = Math.round(science * 1.06);
  if (p.uniGrade === "hotbed") science = Math.round(science * 0.25);
  else if (p.uniGrade === "radical") science = Math.round(science * 0.7);
  else if (p.uniGrade === "politicized") science = Math.round(science * 0.88);
  else if (p.uniGrade === "academic") science = Math.round(science * 1.08);
  if (p.austerity > 0) science = Math.round(science * 0.85);
  if (p.order.legitimacy > 70 && p.order.cohesion > 62 && p.order.unrest < 25) culture = Math.round(culture * 1.08);
  if ((p.goldenLeft ?? 0) > 0) culture = Math.round(culture * (1 + RULES.goldenMod));

  const happyGold = unhappyFactor(g, p);
  cityGold = happyGold < 1 ? Math.floor(cityGold * happyGold + 1e-9) : Math.round(cityGold);
  let cityGoldTaxed = cityGold;
  if (tax === "tithe") cityGoldTaxed = Math.round(cityGold * 0.7);
  if (tax === "levy") cityGoldTaxed = Math.round(cityGold * 1.4);
  const taxRate = (p as Player & { mind?: { tax: number } }).mind?.tax;
  if (typeof taxRate === "number") cityGoldTaxed = Math.round(cityGoldTaxed * (taxRate / 20));
  const vGold = viceGold(p, cities.length) + faithMods(p).gold;
  let gross = Math.round((cityGoldTaxed + tradeGold + connGold) * goldCut(p) * peopleTaxFactor(p)) + vGold + cities.length * 2;
  if (g.turn >= 261) gross += cities.length * 2 + Math.round(cities.reduce((s, c) => s + c.pop, 0) * 0.15);
  else if (g.turn >= 216) gross += cities.length + Math.round(cities.reduce((s, c) => s + c.pop, 0) * 0.1);
  const inflFactor = Math.max(0.48, 1 - p.inflation / 130);
  const afterInflation = Math.round(gross * inflFactor);

  let unitRaw = 0;
  const freeSlots = Math.max(3, cities.length * 3);
  let freeUsed = 0;
  const paidUnits = unitsOf(g, p.id).filter((u) => (UNITS[u.kind]?.maint ?? 0) > 0).sort((a, b) => (UNITS[a.kind]?.maint ?? 0) - (UNITS[b.kind]?.maint ?? 0));
  for (const u of paidUnits) {
    const d = UNITS[u.kind];
    if (!d || d.maint <= 0) continue;
    const home = g.cities.find((c) => c.ownerId === p.id && c.q === u.q && c.r === u.r);
    if (home && mods.garrisonFree) continue;
    if (freeUsed < freeSlots) {
      freeUsed += 1;
      continue;
    }
    let m = d.maint * (1 + p.inflation / 160);
    if (stance === "hard") m *= 0.85;
    if (p.order.muster === "elite") m *= 0.72;
    if (p.order.muster === "mass") m *= 1.12;
    m *= 1 + mods.upkeepPct;
    if (g.turn >= 261) m *= 1.12;
    else if (g.turn >= 216) m *= 1.06;
    unitRaw += Math.max(0, m);
  }
  const unitUpkeep = Math.round(unitRaw);
  let bldgUpkeep = 0;
  for (const c of cities) {
    for (const id of c.buildings) {
      const b = BLDG_BY[id];
      if (!b) continue;
      if (id === "library" && mods.libraryMaintFree) continue;
      if (id === "mint" && mods.mintMaintFree) continue;
      const late = g.turn >= 216 ? 1.15 : g.turn >= 121 ? 1.05 : 1;
      let cost = Math.max(0, Math.round(b.maint * late * 0.5));
      if (p.gold < 8) cost = Math.min(cost, 1);
      const essential = id === "granary" || id === "walls" || id === "castle" || id === "starfort";
      if (p.gold < 20 && !essential) cost = Math.round(cost * 0.5);
      bldgUpkeep += cost;
    }
  }
  let rate = stance === "hard" ? 0.03 : stance === "sound" ? 0.05 : 0.08;
  rate += p.inflation / 350;
  rate += Math.min(0.04, Math.floor(p.debt / 120) * 0.01);
  rate = Math.min(0.12, rate);
  let interest = p.debt > 0 ? Math.max(1, Math.round(Math.min(p.debt, 480) * rate)) : 0;
  if (p.gold < 20 && afterInflation > 0) interest = Math.min(interest, Math.max(0, Math.floor(afterInflation * 0.25)));
  if (p.gold < 15 && afterInflation > unitUpkeep + interest) {
    const room = Math.max(0, afterInflation - unitUpkeep - interest - roadBill(g, p) - courtBill(g, p) - 2);
    if (bldgUpkeep > room) bldgUpkeep = room;
  }
  const roadUpkeep = roadBill(g, p);
  const courtUpkeep = courtBill(g, p);
  const toll = fortToll(g, p);
  const church = p.order.institutions.find((i) => i.id === "church");
  const churchDrain = church?.founded && church.corruption > 40 ? 1 : 0;
  const viceDrain = p.order.vice === "suppress" && p.order.crime <= 6 ? 1 : 0;
  const craftDrain = (p.craft?.holds ?? []).some((h) => h.strength >= 48) && p.gold > 0 ? 2 : 0;
  const net = afterInflation - unitUpkeep - bldgUpkeep - interest - roadUpkeep - courtUpkeep - toll.pay + toll.gain - churchDrain - viceDrain - craftDrain;

  const effects: string[] = [];
  if (p.order.unrest > 60) effects.push("Unrest over 60: growth and production reduced.");
  if (p.order.vice === "indulge") effects.push("Vice licensed.");
  if (p.order.vice === "suppress") effects.push("Vice censured.");
  if (p.order.feudal) effects.push("Feudal writ.");
  if (p.order.crisis?.kind === "regency") effects.push("Regency: laws cannot be changed.");
  if (p.order.crisis?.kind === "strike") effects.push("The clergy have closed the schools.");
  if (p.order.crisis?.kind === "embargo") effects.push("Trade is under embargo.");
  if (tax === "tithe") effects.push("Tithe: less gold from cities, more growth.");
  if (tax === "levy") effects.push("Levy: more gold, slower growth.");
  if (stance === "hard") effects.push("Hard coin: cheaper units, slower production.");
  if (stance === "open") effects.push(p.inflation > 35 ? "Open mint: inflation over 35%." : "Open mint: faster production, rising prices and decadence.");
  if (p.austerity > 0) effects.push(`Austerity: ${p.austerity} turns left.`);
  if (p.reform > 0) effects.push("A reform is still costing legitimacy.");

  let growthNote = "";
  if (p.order.unrest > 68) growthNote = "Unrest over 68: city growth is very slow.";
  else if (p.order.fertility < 40) growthNote = "Fertility under 40: low.";
  else if (p.order.fertility > 62) growthNote = "Fertility over 62: high.";
  else if (tax === "tithe") growthNote = "Tithe: more food kept.";
  else if (tax === "levy") growthNote = "Levy: takes a quarter of the food surplus.";

  const prodM = prodFactor(p, null) * (stance === "hard" ? 0.9 : stance === "open" ? (p.inflation > 35 ? 1.05 : 1.15) : 1) * (p.austerity > 0 ? 0.9 : 1);

  return {
    science: Math.max(0, science),
    culture: Math.max(0, culture),
    faith: Math.max(0, faith),
    tourism: Math.max(0, Math.round(tourism)),
    legitimacy: p.order.legitimacy,
    cohesion: p.order.cohesion,
    unrest: p.order.unrest,
    fertility: p.order.fertility,
    viceGold: vGold,
    cityGold,
    cityGoldTaxed,
    tradeGold,
    connGold,
    gross,
    taxedGross: cityGoldTaxed + tradeGold + connGold,
    afterInflation,
    unitUpkeep,
    bldgUpkeep,
    interest,
    roadUpkeep,
    courtUpkeep,
    churchDrain,
    viceDrain,
    craftDrain,
    rate,
    net,
    prodMod: prodM,
    growthNote,
    inflFactor,
    effects,
  };
}

const CONTACT_RANGE = 4;

function coastalAt(g: Game, q: number, r: number): boolean {
  const tile = at(g, q, r);
  if (!tile) return false;
  if (isWater(tile) || tile.terrain === "coast") return true;
  return neighborsOf(g, q, r).some((n) => isWater(n) || n.terrain === "coast");
}

export function recomputeVision(g: Game, p: Player) {
  if (!p.vis || p.vis.length !== g.tiles.length) p.vis = g.tiles.map(() => 0);
  for (let i = 0; i < p.vis.length; i++) if (p.vis[i] === 2) p.vis[i] = 1;
  const paint = (q: number, r: number, range: number) => {
    for (let dq = -range; dq <= range; dq++) {
      for (let dr = -range; dr <= range; dr++) {
        if (hexDist(q, r, q + dq, r + dr) > range) continue;
        const t = at(g, q + dq, r + dr);
        if (t) p.vis[t.i] = 2;
      }
    }
  };
  for (const u of unitsOf(g, p.id)) {
    const d = UNITS[u.kind];
    const tile = at(g, u.q, u.r);
    let sight = d?.sight ?? 2;
    if (tile?.elev === "hill") sight += 1;
    if (coastalAt(g, u.q, u.r)) sight += 2;
    paint(u.q, u.r, sight);
  }
  for (const c of citiesOf(g, p.id)) paint(c.q, c.r, coastalAt(g, c.q, c.r) ? 4 : 2);
}

function ownedBy(g: Game): Map<string, Tile[]> {
  const map = new Map<string, Tile[]>();
  for (const t of g.tiles) {
    if (!t.ownerId) continue;
    const list = map.get(t.ownerId);
    if (list) list.push(t);
    else map.set(t.ownerId, [t]);
  }
  return map;
}

function presenceOf(g: Game, id: string, owned: Map<string, Tile[]>): { q: number; r: number; coast: boolean }[] {
  const out: { q: number; r: number; coast: boolean }[] = [];
  for (const c of citiesOf(g, id)) out.push({ q: c.q, r: c.r, coast: coastalAt(g, c.q, c.r) });
  for (const u of unitsOf(g, id)) out.push({ q: u.q, r: u.r, coast: coastalAt(g, u.q, u.r) });
  for (const t of owned.get(id) ?? []) out.push({ q: t.q, r: t.r, coast: coastalAt(g, t.q, t.r) });
  return out;
}

function realmsTouch(g: Game, a: Player, b: Player, owned: Map<string, Tile[]>, mine: { q: number; r: number; coast: boolean }[], theirs: { q: number; r: number; coast: boolean }[]): boolean {
  for (const c of citiesOf(g, b.id)) {
    const t = at(g, c.q, c.r);
    if (t && (a.vis[t.i] ?? 0) >= 1) return true;
  }
  for (const u of unitsOf(g, b.id)) {
    const t = at(g, u.q, u.r);
    if (t && (a.vis[t.i] ?? 0) >= 1) return true;
  }
  for (const t of owned.get(b.id) ?? []) {
    if ((a.vis[t.i] ?? 0) >= 1) return true;
  }
  for (const x of mine) {
    for (const y of theirs) {
      const d = hexDist(x.q, x.r, y.q, y.r);
      if (d <= CONTACT_RANGE) return true;
      if (x.coast && y.coast && d <= RULES.seaRange) return true;
    }
  }
  for (const route of g.routes) {
    if (route.left <= 0) continue;
    const from = g.cities.find((c) => c.id === route.fromId);
    const to = g.cities.find((c) => c.id === route.toId);
    if (!from || !to) continue;
    const pair = (from.ownerId === a.id && to.ownerId === b.id) || (from.ownerId === b.id && to.ownerId === a.id);
    if (pair) return true;
  }
  return false;
}

export function contactKey(a: string, b: string) {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function markMet(g: Game, p: Player, o: Player) {
  if (!p.met.includes(o.id)) p.met.push(o.id);
  if (!o.met.includes(p.id)) o.met.push(p.id);
  p.opinion[o.id] = p.opinion[o.id] ?? 0;
  o.opinion[p.id] = o.opinion[p.id] ?? 0;
  g.contacts ??= [];
  const key = contactKey(p.id, o.id);
  if (g.contacts.some((row) => row.key === key)) return;
  g.contacts.push({ key, a: p.id, b: o.id, turn: g.turn });
  if (p.isHuman || o.isHuman) {
    const name = (p.isHuman ? o.stateName : p.stateName) || CIV_BY[p.isHuman ? o.civId : p.civId]?.name || "A neighbor";
    note(g, `First contact with ${name}. Open Foreign to review relations.`, "info", true);
  }
}

export function ensureEarlyContact(g: Game) {
  if (g.turn < 20) return;
  const you = human(g);
  if (!you || you.eliminated || you.met.length) return;
  const home = citiesOf(g, you.id)[0] ?? unitsOf(g, you.id)[0];
  if (!home) return;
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
  if (best) markMet(g, you, best);
}

export function updateContacts(g: Game, p: Player) {
  if (p.eliminated || p.id === BARB) return;
  const owned = ownedBy(g);
  const mine = presenceOf(g, p.id, owned);
  for (const o of g.players) {
    if (o.id === p.id || o.eliminated || o.id === BARB) continue;
    if (p.met.includes(o.id) && o.met.includes(p.id)) continue;
    const theirs = presenceOf(g, o.id, owned);
    if (!realmsTouch(g, p, o, owned, mine, theirs) && !realmsTouch(g, o, p, owned, theirs, mine)) continue;
    markMet(g, p, o);
  }
}

export function updateAllContacts(g: Game) {
  const owned = ownedBy(g);
  const live = g.players.filter((p) => !p.eliminated && p.id !== BARB);
  const bags = new Map(live.map((p) => [p.id, presenceOf(g, p.id, owned)]));
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i];
      const b = live[j];
      if (a.met.includes(b.id) && b.met.includes(a.id)) continue;
      const mine = bags.get(a.id) ?? [];
      const theirs = bags.get(b.id) ?? [];
      if (!realmsTouch(g, a, b, owned, mine, theirs) && !realmsTouch(g, b, a, owned, theirs, mine)) continue;
      markMet(g, a, b);
    }
  }
}

export function power(g: Game, p: Player): number {
  let s = 0;
  for (const u of unitsOf(g, p.id)) {
    if (!isMil(u)) continue;
    const d = UNITS[u.kind];
    s += (d?.str ?? 0) + (d?.ranged ?? 0);
  }
  for (const c of citiesOf(g, p.id)) s += 6 + c.pop * 2;
  return s;
}

export function scoreOf(g: Game, p: Player): number {
  const cities = citiesOf(g, p.id);
  const pop = cities.reduce((s, c) => s + c.pop, 0);
  const land = g.tiles.filter((t) => t.ownerId === p.id).length;
  const continuity = Math.max(0, (p.regime?.generation ?? 1) - 1) * 40 + g.turn;
  return pop * 2 + cities.length * 12 + land + p.techs.length * 8 + p.policies.length * 10 + Math.floor(p.gold / 8) + continuity;
}

export function influence(from: Player, to: Player): { ratio: number; level: string } {
  const denom = Math.max(12, to.cultureBank);
  const ratio = from.tourism / denom;
  const level =
    ratio >= 2 ? "Dominant" : ratio >= 1 ? "Influential" : ratio >= 0.6 ? "Popular" : ratio >= 0.3 ? "Familiar" : ratio >= 0.1 ? "Exotic" : "Unknown";
  return { ratio, level };
}

export function canFoundTerrain(tile: Tile | undefined): boolean {
  if (!tile) return false;
  if (tile.elev === "mountain" || tile.feature === "ice") return false;
  if (!isLand(tile)) return false;
  if (tile.terrain === "snow") return false;
  return true;
}

export function cityDistanceOk(g: Game, q: number, r: number): boolean {
  for (const c of g.cities) if (dist(q, r, c.q, c.r) < RULES.settlerGap) return false;
  return true;
}

export function foundSiteScore(g: Game, q: number, r: number, p: Player | null): number {
  const t = at(g, q, r);
  if (!canFoundTerrain(t) || !t) return -999;
  const mods = p ? gatherMods(g, p) : blankMods();
  let s = 0;
  const y = tileYield(g, p, t, mods, true);
  s += y.food * 2 + y.prod * 2 + y.gold;
  if (t.riverEdges) s += 5;
  if (neighborsOf(g, q, r).some((n) => n.terrain === "coast")) s += 2;
  if (t.terrain === "desert" && t.feature !== "floodplains" && t.feature !== "oasis") s -= 4;
  if (t.terrain === "tundra") s -= 3;
  for (const n of g.tiles) {
    const d = dist(q, r, n.q, n.r);
    if (d < 1 || d > 2) continue;
    if (n.elev === "mountain") continue;
    const ny = tileYield(g, p, n, mods);
    s += ny.food * 2 + ny.prod + ny.gold;
    if (n.resource && (p ? revealed(p, n.resource) : RESOURCES[n.resource]?.kind !== "strategic")) {
      const rk = RESOURCES[n.resource]?.kind;
      if (rk === "luxury") s += 6;
      else if (rk === "bonus") s += 3;
      else if (rk === "strategic") s += 4;
    }
    if (n.riverEdges) s += 1;
  }
  return Math.round(s);
}

export function siteBand(score: number): string {
  if (score >= 28) return "A strong site";
  if (score >= 20) return "A fair site";
  if (score >= 12) return "A thin site";
  return "A hungry site";
}

export function workTurns(g: Game, p: Player, base: number): number {
  const speed = Math.min(0.65, gatherMods(g, p).workerSpeedPct);
  return Math.max(1, Math.round(base * (1 - speed)));
}

export interface JobOpt {
  id: string;
  name: string;
  turns: number;
  /** Set when the improvement needs a tech the player lacks. */
  locked?: string;
}

export function legalJobs(g: Game, p: Player, tile: Tile): JobOpt[] {
  if (tile.ownerId !== p.id || tile.elev === "mountain" || tile.feature === "ice") return [];
  const out: JobOpt[] = [];
  const push = (id: string, name: string, base: number) => {
    if (!out.some((o) => o.id === id)) out.push({ id, name, turns: workTurns(g, p, base) });
  };
  if (tile.pillaged && tile.improvement) push("repair", "Repair", 2);
  const water = isWater(tile);
  if (!water && (tile.feature === "forest" || tile.feature === "jungle")) push("chop", "Chop", 3);
  if (!water && hasTech(p, "wheel") && !tile.road) push("road", "Road", 2);
  if (!water && hasTech(p, "masonry")) push("fort", "Fort", IMPROVEMENTS.fort.turns);
  if (!water && hasTech(p, "feudalism")) push("castle", "Castle", IMPROVEMENTS.castle.turns);
  if (!water && hasTech(p, "gunpowder")) push("starfort", "Star fort", IMPROVEMENTS.starfort.turns);
  if (!water && (tile.riverEdges || isNavigableRiver(tile)) && hasTech(p, "agriculture")) push("irrigation", "Irrigation", IMPROVEMENTS.irrigation.turns);
  if (!water && hasTech(p, "industry") && tile.road) push("railroad", "Railroad", IMPROVEMENTS.railroad.turns);
  if (!water && hasTech(p, "banking")) push("canal", "Canal", IMPROVEMENTS.canal.turns);
  const hidden = !!tile.resource && !revealed(p, tile.resource);
  const res = tile.resource && !hidden ? RESOURCES[tile.resource] : null;
  if (res) {
    const impId = res.impAlt && water ? res.impAlt : res.imp;
    const imp = IMPROVEMENTS[impId];
    if (imp && hasTech(p, imp.tech)) push(imp.id, imp.name, imp.turns);
    else if (imp) out.push({ id: imp.id, name: imp.name, turns: imp.turns, locked: TECH_BY[imp.tech]?.name ?? imp.tech });
    return out;
  }
  if (water) {
    if (tile.resource === "fish" && revealed(p, "fish") && hasTech(p, "sailing")) push("boats", "Fishing boats", 4);
    return out;
  }
  const flat = tile.elev === "flat";
  const open = tile.feature === "none" || tile.feature === "floodplains" || tile.feature === "oasis";
  if (flat && open && hasTech(p, "agriculture") && tile.terrain !== "snow") push("farm", "Farm", 5);
  else if (!flat && tile.elev === "hill" && open && hasTech(p, "agriculture") && hasFreshWater(g, tile)) push("farm", "Farm", 5);
  if (!hidden) lockMissing(out, p, tile, flat, open);
  if (tile.elev === "hill" && hasTech(p, "mining")) push("mine", "Mine", 7);
  if (hasTech(p, "currency") && tile.feature !== "marsh") push("post", "Trading post", 5);
  if (tile.feature === "forest" && hasTech(p, "mining")) push("lumber", "Lumber camp", 6);
  return out;
}

/** Adds greyed improvements that fit the tile but need a tech, naming the tech. */
function lockMissing(out: JobOpt[], p: Player, tile: Tile, flat: boolean, open: boolean) {
  const add = (id: string, tech: string, ok: boolean) => {
    if (!ok || hasTech(p, tech) || out.some((o) => o.id === id)) return;
    out.push({ id, name: IMPROVEMENTS[id]?.name ?? id, turns: IMPROVEMENTS[id]?.turns ?? 0, locked: TECH_BY[tech]?.name ?? tech });
  };
  add("road", "wheel", !tile.road);
  add("irrigation", "agriculture", !!(tile.riverEdges || isNavigableRiver(tile)));
  add("farm", "agriculture", flat && open && tile.terrain !== "snow");
  add("mine", "mining", tile.elev === "hill");
  add("post", "currency", tile.feature !== "marsh");
  add("lumber", "mining", tile.feature === "forest");
}

export function availableTechs(p: Player) {
  return Object.values(TECH_BY).filter((t) => t.cost > 0 && !p.techs.includes(t.id) && t.prereqs.every((r) => p.techs.includes(r)));
}

export function researchTurns(g: Game, p: Player): number | null {
  if (!p.research) return null;
  const tech = TECH_BY[p.research];
  if (!tech) return null;
  const sci = Math.max(1, forecast(g, p).science);
  const have = (p.progress[p.research] ?? 0) + (p.research ? 0 : 0);
  const left = tech.cost - have;
  if (left <= 0) return 1;
  return Math.max(1, Math.ceil(left / sci));
}

export function clerk(g: Game, p: Player): string {
  const cities = citiesOf(g, p.id);
  if (!cities.length) return "No capital.";
  if (p.order.crisis?.kind === "regency") return "Regency: the nobles hold power. You cannot change laws.";
  if (p.order.feudal) return "Feudal writ: local lords hold part of the realm.";
  if (p.austerity > 0) return `Austerity after default: ${p.austerity} turns left.`;
  if (p.order.unrest > 60) return `Unrest ${Math.round(p.order.unrest)}.`;
  const worst = [...p.order.factions].sort((a, b) => a.mood - b.mood)[0];
  if (worst && worst.mood < -20) return `${worst.id === "nobles" ? "Nobles" : worst.id === "clergy" ? "Clergy" : worst.id === "merchants" ? "Merchants" : "Commons"} are unhappy.`;
  if (p.order.decadence > 40 && p.warWith.length === 0) return `Decadence ${Math.round(p.order.decadence)}.`;
  if ((p.anarchy ?? 0) > 0) return `Anarchy: ${p.anarchy} turns left.`;
  if ((p.people ?? 50) < 30) return "The People are thin.";
  if (p.inflation > 22) return `Inflation ${Math.round(p.inflation)}%.`;
  if (p.order.fertility < 42) return `Fertility ${Math.round(p.order.fertility)}.`;
  if (!p.pantheon && p.faith >= RULES.pantheonFaith) return "You have enough faith to found a pantheon.";
  const owned = p.policies.filter((id) => !POLICY_BY[id]?.finisher).length;
  if (p.freePolicy || p.culture >= policyCost(owned)) return "A creed is available.";
  if (!p.research) return "Choose research.";
  if (!unitsOf(g, p.id).some((u) => u.kind === "worker")) return "You have no worker.";
  if (p.warWith.length) return "At war.";
  return "";
}

export function describeTile(g: Game, p: Player | null, tile: Tile): string[] {
  const ter = TERRAIN[tile.terrain];
  const lines: string[] = [];
  let name = ter?.name ?? tile.terrain;
  if (tile.elev === "hill") name += " hill";
  if (tile.elev === "mountain") name = "Mountain";
  if (tile.feature === "ruin") name = `Ruin, ${name}`;
  else if (tile.feature === "village") name = `Village, ${name}`;
  else if (tile.feature && tile.feature !== "none" && tile.feature !== "ice") name = `${FEATURES[tile.feature]?.name ?? tile.feature}, ${name}`;
  if (tile.feature === "ice") name = "Ice";
  lines.push(name);
  if (isNavigableRiver(tile)) lines.push("Navigable river (fresh water, naval travel). Ships can sail here. Entering or leaving ends a land unit's move unless a road crosses.");
  else if (tile.riverEdges && ter && !ter.water && tile.elev !== "mountain") lines.push("Fresh-water river (fresh water, no naval travel). Crossing ends the move unless a road crosses.");
  const owner = tile.ownerId ? playerBy(g, tile.ownerId) : null;
  if (owner) lines.push(CIV_BY[owner.civId]?.name ?? "Claimed");
  else if (tile.ownerId === BARB) lines.push("Brigand ground");
  const viewer = owner ?? p;
  if (tile.resource && viewer && revealed(viewer, tile.resource)) {
    const res = RESOURCES[tile.resource];
    if (res) {
      const bits = [res.food ? `+${res.food} food` : "", res.prod ? `+${res.prod} hammers` : "", res.gold ? `+${res.gold} gold` : ""].filter(Boolean);
      lines.push(`${res.name}: ${bits.join(", ") || "no yield"}`);
    } else lines.push(tile.resource);
  } else if (tile.resource && viewer && !revealed(viewer, tile.resource)) {
    lines.push("Undiscovered resource");
  }
  if (tile.improvement && !tile.pillaged) lines.push(IMPROVEMENTS[tile.improvement]?.name ?? tile.improvement);
  if (tile.elev !== "mountain" && tile.feature !== "ice") {
    const y = tileYield(g, viewer, tile, viewer ? gatherMods(g, viewer) : blankMods());
    const bits = [y.food ? `${y.food} food` : "", y.prod ? `${y.prod} production` : "", y.gold ? `${y.gold} gold` : ""].filter(Boolean);
    lines.push(`Yields: ${bits.join(", ") || "none"}`);
    lines.push(...tileTechNotes(g, viewer, tile));
    if (viewer && (viewer.goldenLeft ?? 0) > 0 && y.gold > 0) lines.push("Golden Age +1 gold ↑");
  }
  if (tile.pillaged) lines.push("Pillaged");
  if (tile.road) lines.push("Road");
  if (tile.natural && NATURALS[tile.natural]) lines.push(NATURALS[tile.natural].name);
  if (tile.job) lines.push(`Work: ${tile.job.kind} (${tile.job.left})`);
  if (canFoundTerrain(tile) && p) {
    const sc = foundSiteScore(g, tile.q, tile.r, p);
    lines.push(siteBand(sc));
  }
  return lines;
}

/** Food to grow from pop to pop+1: floor(scale * (15 + 8(n-1) + (n-1)^1.5)). */
export function popNeed(pop: number): number {
  const n = Math.max(1, pop) - 1;
  return Math.max(1, Math.floor(RULES.growthScale * (15 + 8 * n + Math.pow(n, 1.5))));
}

export function policyReady(p: Player): boolean {
  const n = p.policies.filter((id) => !POLICY_BY[id]?.finisher).length;
  return p.freePolicy || p.culture >= policyCost(n);
}

export function policyKey(p: Player): string {
  const n = p.policies.filter((id) => !POLICY_BY[id]?.finisher).length;
  return `${n}:${p.freePolicy ? 1 : 0}:${policyReady(p) ? 1 : 0}`;
}

export function knownCiv(p: Player, id: string): boolean {
  return p.met.includes(id);
}

void WONDERS;
void PANTHEONS;
void DIRS;
