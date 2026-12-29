import { BLDG_BY, CIV_BY, IMPROVEMENTS, PANTHEONS, POLICIES, POLICY_BY, PROMOTIONS, PROMO_BY, RESOURCES, RULES, TECH_BY, TREES, UNITS, policyCost, xpForLevel, type PromoDef } from "./data";
import { formatMen, hostOf, hostRoom, shedHost } from "./host";
import { dirIndex, hexDist, hexKey } from "./hex";
import {
  appease,
  applyLawShock,
  canLegislate,
  lawOpposition,
  milFactor,
  onCreed,
  orderCtx,
  restoreWrit,
  tickOrder,
} from "./order";
import { easeHierarchy, nameHeir, patronizeSecondRite, paySteppe, setSerfdom, tickFaith, tickRealm } from "./faiths";
import { hostileBlock, tickInstitutions } from "./institutions";
import { queueJoin } from "./incorporation";
import { installSuccessor } from "./regime";
import { tickCraft } from "./statecraft";
import { tickFaithPath } from "./faithpath";
import { tickGovernment } from "./government";
import { tickPeople } from "./people";
import { checkEnd, mindOf, peopleCount, peopleInUnits, seedCommunities, tickNation } from "./nation";
import { tickUnify } from "./unify";
import { levantTick, tickRealmSystems } from "./realm";
import { fortsOf } from "./zoc";
import { enemyZoc, roadBonusBlocked } from "./zoc";
import { tribeOf } from "./peoples";
import { claimSite, finishCampQuest } from "./events";
import { makeRng } from "./rng";
import type { City, Game, Player, QueueItem, Stance, Tax, Tile, Unit } from "./types";
import {
  avoidsGrowth,
  BARB,
  assign,
  at,
  capitalOf,
  citiesOf,
  cityAt,
  cityDistanceOk,
  cityNumbers,
  cityReport,
  cityStrength,
  canFoundTerrain,
  dist,
  happiness,
  goldenNeed,
  revealed,
  forecast,
  gatherMods,
  goldCost,
  hasTech,
  isHostile,
  isLand,
  isMil,
  isWater,
  isNavigableRiver,
  isPortCity,
  itemCost,
  legalJobs,
  luxuryCopies,
  neighborsOf,
  note,
  playerBy,
  power,
  treeLockReason,
  upgradeCost,
  upgradeReason,
  recomputeVision,
  availableTechs,
  supplyOf,
  uid,
  unitsAt,
  unitsOf,
  updateContacts,
  usedSupply,
  type CityReport,
} from "./model";

export interface DealSpec {
  goldGive: number;
  goldAsk: number;
  luxGive: string | null;
  luxGet: string | null;
  peace: boolean;
  borders: boolean;
}

export interface Reach {
  cost: Map<number, number>;
  prev: Map<number, number>;
  end: Set<number>;
}

function roll(g: Game): number {
  const r = makeRng(g.rng || 1);
  const n = r.next();
  g.rng = r.state();
  return n;
}

function fx(g: Game, q: number, r: number, text: string, color: string) {
  g.fx.push({ q, r, text, color });
  if (g.fx.length > 30) g.fx.shift();
}

function harm(att: number, def: number, g: Game): number {
  const base = 30 * Math.exp(0.04 * (att - def));
  return Math.max(4, Math.round(base * (0.85 + roll(g) * 0.3)));
}

export function harmMean(att: number, def: number): number {
  return Math.max(4, Math.round(30 * Math.exp(0.04 * (att - def))));
}

export function passable(g: Game, unit: Unit, tile: Tile): boolean {
  if (tile.elev === "mountain" || tile.feature === "ice") return false;
  const def = UNITS[unit.kind];
  if (!def) return false;
  if (def.domain === "sea") {
    if (tile.terrain === "ocean" || tile.terrain === "coast" || tile.terrain === "lake" || isNavigableRiver(tile)) return true;
    const city = cityAt(g, tile.q, tile.r);
    if (city && isPortCity(g, city)) return true;
    return false;
  }
  if (unit.embarked && isNavigableRiver(tile)) return true;
  if (!isWater(tile)) return isLand(tile) || tile.terrain === "snow";
  if (unit.kind === "scout" && (tile.terrain === "coast" || tile.terrain === "lake")) return true;
  if (unit.ownerId === BARB) return false;
  const p = playerBy(g, unit.ownerId);
  if (!p || !hasTech(p, "optics")) return false;
  return tile.terrain !== "ocean";
}

function crossesRiver(from: Tile, to: Tile): boolean {
  const di = dirIndex(to.q - from.q, to.r - from.r);
  if (di >= 0 && (from.riverEdges & (1 << di))) return true;
  const back = dirIndex(from.q - to.q, from.r - to.r);
  return back >= 0 && (to.riverEdges & (1 << back)) !== 0;
}

/** Land unit walking into or out of a navigable river channel, or between two channel tiles across a river edge. */
function navRiverCross(unit: Unit, from: Tile, to: Tile): boolean {
  const def = UNITS[unit.kind];
  if (!def || def.domain !== "land" || unit.embarked) return false;
  const a = isNavigableRiver(from);
  const b = isNavigableRiver(to);
  if (a !== b) return true;
  return a && b && crossesRiver(from, to);
}

function stepCost(unit: Unit, tile: Tile): number {
  const def = UNITS[unit.kind];
  if (!def) return 1;
  if (def.domain === "sea" || unit.embarked || unit.kind === "scout") return 1;
  const rough = tile.elev === "hill" || tile.feature === "forest" || tile.feature === "jungle" || tile.feature === "marsh";
  if (rough && !tile.road) return 2;
  return 1;
}

function embarking(unit: Unit, from: Tile, to: Tile): boolean {
  const def = UNITS[unit.kind];
  return !!def && def.domain === "land" && !isWater(from) && isWater(to);
}

function bordersOpen(g: Game, unit: Unit, ownerId: string): boolean {
  const owner = playerBy(g, ownerId);
  const mover = playerBy(g, unit.ownerId);
  if (!owner || !mover) return false;
  return (owner.grantsOB[mover.id] ?? 0) > g.turn;
}

function foreignGround(g: Game, unit: Unit, tile: Tile): boolean {
  if (!tile.ownerId || tile.ownerId === unit.ownerId || tile.ownerId === BARB) return false;
  if (isHostile(g, unit.ownerId, tile.ownerId)) return false;
  return !bordersOpen(g, unit, tile.ownerId);
}

function blocked(g: Game, unit: Unit, tile: Tile): boolean {
  for (const o of unitsAt(g, tile.q, tile.r)) {
    if (o.id === unit.id) continue;
    if (o.ownerId === unit.ownerId) continue;
    if (!isMil(o) && isHostile(g, unit.ownerId, o.ownerId)) continue;
    return true;
  }
  const city = cityAt(g, tile.q, tile.r);
  if (city && city.ownerId !== unit.ownerId && city.ownerId !== BARB) {
    if (isHostile(g, unit.ownerId, city.ownerId)) return true;
    if (!bordersOpen(g, unit, city.ownerId)) return true;
  }
  if (foreignGround(g, unit, tile)) return true;
  return false;
}

function canEnd(g: Game, unit: Unit, tile: Tile): boolean {
  if (blocked(g, unit, tile)) return false;
  const city = cityAt(g, tile.q, tile.r);
  if (city && city.ownerId !== unit.ownerId && city.ownerId !== BARB && !isHostile(g, unit.ownerId, city.ownerId)) return false;
  const cls = isMil(unit) ? "mil" : "civ";
  for (const o of unitsAt(g, tile.q, tile.r)) {
    if (o.id === unit.id) continue;
    if (o.ownerId === unit.ownerId && (isMil(o) ? "mil" : "civ") === cls) return false;
  }
  return true;
}

export function reachMap(g: Game, unit: Unit): Reach {
  const cost = new Map<number, number>();
  const prev = new Map<number, number>();
  const end = new Set<number>();
  const sk = hexKey(unit.q, unit.r);
  cost.set(sk, 0);
  const heap: { k: number; q: number; r: number; spent: number; left: number }[] = [
    { k: sk, q: unit.q, r: unit.r, spent: 0, left: unit.moves },
  ];
  while (heap.length) {
    heap.sort((a, b) => a.spent - b.spent);
    const cur = heap.shift()!;
    if (cur.spent !== (cost.get(cur.k) ?? -1)) continue;
    const from = at(g, cur.q, cur.r);
    if (!from || cur.left <= 0) continue;
    for (const n of neighborsOf(g, cur.q, cur.r)) {
      if (!passable(g, unit, n) || blocked(g, unit, n)) continue;
      const embark = embarking(unit, from, n);
      let step = embark ? cur.left : stepCost(unit, n);
      if (!embark && crossesRiver(from, n) && !(from.road && n.road)) step = Math.max(step, cur.left);
      if (!embark && navRiverCross(unit, from, n) && !(from.road && n.road)) step = Math.max(step, cur.left);
      const nextLeft = embark ? 0 : cur.left >= step ? cur.left - step : 0;
      if (!canEnd(g, unit, n) && nextLeft === 0) continue;
      const spent = cur.spent + (cur.left - nextLeft);
      const nk = hexKey(n.q, n.r);
      const old = cost.get(nk);
      if (old !== undefined && old <= spent) continue;
      cost.set(nk, spent);
      prev.set(nk, cur.k);
      if (canEnd(g, unit, n)) end.add(nk);
      if (nextLeft > 0) heap.push({ k: nk, q: n.q, r: n.r, spent, left: nextLeft });
    }
  }
  return { cost, prev, end };
}

function reconstruct(unit: Unit, q: number, r: number, reach: Reach): Tile[] {
  const tiles: Tile[] = [];
  let k = hexKey(q, r);
  const start = hexKey(unit.q, unit.r);
  const guard = new Set<number>();
  while (k !== start && !guard.has(k)) {
    guard.add(k);
    const prev = reach.prev.get(k);
    if (prev === undefined) return [];
    tiles.push({ q: (k / 400) | 0, r: 0 } as Tile);
    k = prev;
  }
  return [];
}

function pathFrom(g: Game, unit: Unit, q: number, r: number, reach: Reach): Tile[] {
  const out: Tile[] = [];
  let k = hexKey(q, r);
  const start = hexKey(unit.q, unit.r);
  const seen = new Set<number>();
  while (k !== start) {
    if (seen.has(k)) return [];
    seen.add(k);
    const tile = [...(g.index?.values() ?? [])].find((t) => hexKey(t.q, t.r) === k) ?? atFromKey(g, k);
    if (!tile) return [];
    out.push(tile);
    const prev = reach.prev.get(k);
    if (prev === undefined) return [];
    k = prev;
  }
  out.reverse();
  return out;
}

function atFromKey(g: Game, k: number): Tile | undefined {
  const r = (k % 400) - 160;
  const q = ((k / 400) | 0) - 160;
  return at(g, q, r);
}

export function previewPath(g: Game, unit: Unit, q: number, r: number): Tile[] {
  const reach = reachMap(g, unit);
  if (reach.end.has(hexKey(q, r))) return pathFrom(g, unit, q, r, reach);
  return astar(g, unit, q, r) ?? [];
}

function astar(g: Game, unit: Unit, gq: number, gr: number): Tile[] | null {
  const goal = at(g, gq, gr);
  if (!goal || !passable(g, unit, goal)) return null;
  const startK = hexKey(unit.q, unit.r);
  const gScore = new Map<number, number>([[startK, 0]]);
  const prev = new Map<number, number>();
  const open: { k: number; q: number; r: number; f: number }[] = [{ k: startK, q: unit.q, r: unit.r, f: dist(unit.q, unit.r, gq, gr) }];
  const closed = new Set<number>();
  let found = false;
  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift()!;
    if (closed.has(cur.k)) continue;
    if (cur.q === gq && cur.r === gr) {
      found = true;
      break;
    }
    closed.add(cur.k);
    const from = at(g, cur.q, cur.r);
    if (!from) continue;
    for (const n of neighborsOf(g, cur.q, cur.r)) {
      if (!passable(g, unit, n)) continue;
      const nk = hexKey(n.q, n.r);
      if (blocked(g, unit, n) && !(n.q === gq && n.r === gr)) continue;
      if (!(n.q === gq && n.r === gr) && !canEnd(g, unit, n) && false) continue;
      const ns = (gScore.get(cur.k) ?? 0) + stepCost(unit, n);
      if (ns < (gScore.get(nk) ?? 1e9)) {
        gScore.set(nk, ns);
        prev.set(nk, cur.k);
        open.push({ k: nk, q: n.q, r: n.r, f: ns + dist(n.q, n.r, gq, gr) });
      }
    }
  }
  if (!found) return null;
  const out: Tile[] = [];
  let k = hexKey(gq, gr);
  const seen = new Set<number>();
  while (k !== startK) {
    if (seen.has(k)) return null;
    seen.add(k);
    const tile = atFromKey(g, k);
    if (!tile) return null;
    out.push(tile);
    const p = prev.get(k);
    if (p === undefined) return null;
    k = p;
  }
  out.reverse();
  return out;
}

function claimRuin(g: Game, unit: Unit, tile: Tile) {
  claimSite(g, unit, tile);
}

function afterMove(g: Game, unit: Unit) {
  const p = playerBy(g, unit.ownerId);
  if (!p) return;
  recomputeVision(g, p);
  updateContacts(g, p);
  const tile = at(g, unit.q, unit.r);
  if (!tile?.ownerId || tile.ownerId === unit.ownerId || tile.ownerId === BARB) return;
  if (isHostile(g, unit.ownerId, tile.ownerId)) return;
  const owner = playerBy(g, tile.ownerId);
  if (!owner) return;
  if ((owner.grantsOB[p.id] ?? 0) > g.turn) return;
  if ((p.trespassTurn[owner.id] ?? -1) === g.turn) return;
  p.trespassTurn[owner.id] = g.turn;
  owner.opinion[p.id] = (owner.opinion[p.id] ?? 0) - 2;
  if (p.isHuman) note(g, `Troops stand on ${ownerCiv(owner)} ground without a grant.`, "bad", true);
}

function ownerCiv(p: Player): string {
  return CIV_BY[p.civId]?.name ?? p.civId;
}

function stepInto(g: Game, unit: Unit, tile: Tile): boolean {
  if (unit.moves <= 0) return false;
  if (!passable(g, unit, tile) || blocked(g, unit, tile)) return false;
  const from = at(g, unit.q, unit.r);
  if (!from) return false;
  const embark = embarking(unit, from, tile);
  const zoc = enemyZoc(g, unit, tile);
  const fromZoc = from ? enemyZoc(g, unit, from) : null;
  if (fromZoc && zoc && fromZoc.q === zoc.q && fromZoc.r === zoc.r && !(tile.q === zoc.q && tile.r === zoc.r)) return false;
  let cost = embark ? unit.moves : stepCost(unit, tile);
  if (tile.road && roadBonusBlocked(g, unit, tile) && cost < 2) cost = 2;
  if (!embark && crossesRiver(from, tile) && !(from.road && tile.road)) cost = Math.max(cost, unit.moves);
  if (!embark && navRiverCross(unit, from, tile) && !(from.road && tile.road)) cost = Math.max(cost, unit.moves);
  const nextLeft = embark || zoc ? 0 : unit.moves >= cost ? unit.moves - cost : 0;
  if (!canEnd(g, unit, tile) && nextLeft === 0) return false;
  unit.q = tile.q;
  unit.r = tile.r;
  claimRuin(g, unit, tile);
  unit.moves = nextLeft;
  unit.acted = true;
  const def = UNITS[unit.kind];
  unit.embarked = !!def && def.domain === "land" && (isWater(tile) || (unit.embarked && isNavigableRiver(tile)));
  unit.marched = true;
  unit.fortify = 0;
  unit.sleep = false;
  if (from.job?.unitId === unit.id) from.job = null;
  for (const o of [...unitsAt(g, tile.q, tile.r)]) {
    if (o.id === unit.id) continue;
    if (!isMil(o) && isHostile(g, unit.ownerId, o.ownerId)) captureCivilian(g, unit, o);
  }
  clearCamp(g, unit, tile);
  return true;
}

function captureCivilian(g: Game, att: Unit, civ: Unit) {
  const owner = playerBy(g, civ.ownerId);
  const taker = playerBy(g, att.ownerId);
  if (civ.kind === "worker" && taker) {
    civ.ownerId = att.ownerId;
    civ.moves = 0;
    civ.marched = true;
    civ.fortify = 0;
    civ.sleep = false;
    if (taker.isHuman || owner?.isHuman) note(g, "A worker was taken.", "war", true);
  } else {
    if (taker) taker.gold += 20;
    if (taker?.isHuman || owner?.isHuman) note(g, "A settler was lost.", "war", true);
    removeUnit(g, civ);
    if (owner) checkElim(g, owner);
  }
}

function clearCamp(g: Game, unit: Unit, tile: Tile) {
  if (!isMil(unit) || unit.ownerId === BARB) return;
  const i = g.camps.findIndex((c) => c.q === tile.q && c.r === tile.r);
  if (i < 0) return;
  g.camps.splice(i, 1);
  const p = playerBy(g, unit.ownerId);
  if (!p) return;
  p.gold += RULES.campGold;
  const bonus = p.policies.includes("command") ? 10 : 0;
  p.culture += RULES.campCulture + bonus;
  p.cultureBank += RULES.campCulture + bonus;
  if (p.isHuman) note(g, `Brigand camp cleared. +${RULES.campGold} gold.`, "good", true);
  finishCampQuest(g, p, tile.q, tile.r);
}

export function removeUnit(g: Game, unit: Unit) {
  for (const t of g.tiles) if (t.job?.unitId === unit.id) t.job = null;
  g.units = g.units.filter((u) => u.id !== unit.id);
}

function eliminateUnit(g: Game, unit: Unit, killer?: Unit) {
  const owner = playerBy(g, unit.ownerId);
  const kp = killer ? playerBy(g, killer.ownerId) : undefined;
  if (kp) kp.gold += RULES.spoilGold;
  const name = UNITS[unit.kind]?.name ?? "Unit";
  if (owner?.isHuman) note(g, `${name} lost.`, "bad", true);
  else if (kp?.isHuman) note(g, `${name} destroyed.`, "good", true);
  removeUnit(g, unit);
  if (owner) checkElim(g, owner);
}

function checkElim(g: Game, p: Player) {
  if (p.eliminated) return;
  if (citiesOf(g, p.id).length) return;
  if (unitsOf(g, p.id).some((u) => u.kind === "settler")) return;
  if (p.isHuman && peopleInUnits(g, p) && mindOf(p).identity > 0) return;
  const mind = mindOf(p);
  if (mind.identity > 0) {
    mind.stateless = true;
    seedCommunities(g, p);
    if (peopleCount(g, p) <= 0 && !mind.communities.length) {
      mind.communities.push({ cityId: "remnant", hostId: "", size: 1, identity: mind.identity, status: "subjects", stance: "quiet" });
    }
    if (peopleCount(g, p) > 0) {
      note(g, `${civName(p)} holds no city. The people continue without a state.`, "war", p.isHuman);
      return;
    }
    mind.stateless = false;
  }
  p.eliminated = true;
  for (const u of [...unitsOf(g, p.id)]) {
    if (isMil(u)) {
      u.ownerId = BARB;
      u.kind = "brute";
      u.hp = Math.min(60, u.hp);
      u.fortify = 0;
      u.sleep = false;
    } else removeUnit(g, u);
  }
  note(g, `${civName(p)} has fallen. Its soldiers turned brigand.`, "war", true);
  if (p.isHuman && !g.victory) {
    g.victory = { kind: "defeat", winnerId: "", text: "Your starting people are gone, by destruction or by full assimilation. You are defeated." };
  }
  checkDomination(g);
}

function checkDomination(g: Game) {
  if (g.victory) return;
  const pending = g.players.filter((p) => !p.originalCapitalId && !p.eliminated);
  if (pending.length) return;
  const caps = g.players
    .map((p) => (p.originalCapitalId ? g.cities.find((c) => c.id === p.originalCapitalId) : undefined))
    .filter((c): c is City => !!c);
  if (caps.length < 2) return;
  const owner = caps[0].ownerId;
  if (owner === BARB) return;
  if (!caps.every((c) => c.ownerId === owner)) return;
  const p = playerBy(g, owner);
  g.victory = {
    kind: "domination",
    winnerId: owner,
    text: `${p ? civName(p) : "An empire"} holds every original capital.`,
  };
}

export function civName(p: Player): string {
  if (p.stateName) return p.stateName;
  return tribeOf(p)?.name ?? CIV_BY[p.civId]?.name ?? p.civId;
}

export function civLabel(p: Player): string {
  const name = civName(p);
  return /^(The|A|An) /.test(name) ? name : `The ${name}`;
}

function civVerb(p: Player, one: string, many: string): string {
  return /s$/.test(civName(p)) ? many : one;
}

export interface CombatModLine {
  label: string;
  pct: number;
}

export interface CombatBreakdown {
  base: number;
  pctTotal: number;
  injuredMult: number;
  spocMult: number;
  shortageMult: number;
  final: number;
  lines: CombatModLine[];
}

export interface CombatOpts {
  mode: "melee" | "ranged";
  defending: boolean;
  target?: Unit;
  targetTile?: Tile;
  vsCity?: boolean;
  vsRanged?: boolean;
  otherOwnerId?: string;
}

export function isRoughTile(tile: Tile | undefined): boolean {
  if (!tile) return false;
  return tile.elev === "hill" || tile.feature === "forest" || tile.feature === "jungle";
}

export function unitRange(u: Unit): number {
  const d = UNITS[u.kind];
  if (!d || d.range <= 0) return 0;
  return d.range + (u.promo.includes("range") ? 1 : 0);
}

function countPromos(u: Unit, ids: string[]): number {
  let n = 0;
  for (const id of ids) if (u.promo.includes(id)) n += 1;
  return n;
}

export function flankingCount(g: Game, att: Unit, defTile: Tile): number {
  let n = 0;
  for (const nb of neighborsOf(g, defTile.q, defTile.r)) {
    if (nb.q === att.q && nb.r === att.r) continue;
    if (unitsAt(g, nb.q, nb.r).some((o) => o.ownerId === att.ownerId && o.id !== att.id && isMil(o))) n += 1;
  }
  return n;
}

export function injuredPenalty(hp: number): number {
  const steps = Math.floor(Math.max(0, 100 - hp) / 20);
  return Math.max(0.5, 1 - steps * 0.1);
}

export function combatBreakdown(g: Game, unit: Unit, opts: CombatOpts): CombatBreakdown {
  const d = UNITS[unit.kind];
  const base = Math.max(1, d ? (opts.mode === "ranged" ? d.ranged : d.str) : 1);
  const lines: CombatModLine[] = [];
  const add = (label: string, pct: number) => {
    if (pct !== 0) lines.push({ label, pct });
  };

  const p = playerBy(g, unit.ownerId);
  const mods = p ? gatherMods(g, p) : null;
  const tile = at(g, unit.q, unit.r);
  const fightTile = opts.defending ? tile : (opts.targetTile ?? (opts.target ? at(g, opts.target.q, opts.target.r) : tile));
  const rough = isRoughTile(fightTile);
  const open = !!fightTile && !rough && fightTile.feature !== "marsh" && !isWater(fightTile);

  // Terrain & fortification on defender
  if (opts.defending && tile && !isWater(tile)) {
    if (rough) add("Rough terrain", 25);
    else if (tile.feature === "marsh") add("Marsh", -15);
    else add("Open terrain", -10);
    if (tile.improvement === "fort" && !tile.pillaged) add("Fort", 30);
    if (unit.fortify >= 2) add("Fortified (2+ turns)", 50);
    else if (unit.fortify === 1) add("Fortified (1 turn)", 25);
  }

  // Flanking & river crossing on melee attacker
  if (!opts.defending && opts.mode === "melee" && opts.targetTile && !opts.vsCity) {
    const flank = flankingCount(g, unit, opts.targetTile);
    if (flank > 0) add("Flanking (" + flank + ")", flank * 10);
  }
  if (!opts.defending && opts.mode === "melee" && tile && opts.targetTile && !unit.promo.includes("amphibious")) {
    if (riverAttackPenalty(unit, tile, opts.targetTile) < 1) add("River crossing", -20);
  }

  // Unit class counters & siege vs city
  const targetDef = opts.target ? UNITS[opts.target.kind] : null;
  if (d && targetDef?.cls === "mounted") {
    if (d.id === "spearman" || d.id === "pikeman" || d.id === "lancer") add("Vs mounted", 50);
    if (unit.promo.includes("formation")) add("Formation", 33);
  }
  if (!opts.defending && opts.vsCity && d?.cls === "siege") {
    add("Siege vs city", 50);
  }

  // Promotions
  if (unit.promo.includes("drill")) add("Drill", 10);
  const drillN = countPromos(unit, ["drill1", "drill2", "drill3"]);
  if (drillN && opts.mode === "melee" && rough) add("Drill", drillN * 15);
  const shockN = countPromos(unit, ["shock1", "shock2", "shock3"]);
  if (shockN && opts.mode === "melee" && open) add("Shock", shockN * 15);
  const accN = countPromos(unit, ["accuracy1", "accuracy2", "accuracy3"]);
  if (accN && opts.mode === "ranged" && open) add("Accuracy", accN * 15);
  const barN = countPromos(unit, ["barrage1", "barrage2", "barrage3"]);
  if (barN && opts.mode === "ranged" && rough) add("Barrage", barN * 15);
  const covN = countPromos(unit, ["cover1", "cover2"]);
  if (covN && opts.defending && opts.vsRanged) add("Cover", covN * 25);

  // Policies & happiness
  if (p && mods) {
    if (d && (d.cls === "melee" || d.cls === "mounted") && opts.mode === "melee" && mods.meleePct) {
      add("Policies", Math.round(mods.meleePct * 100));
    }
    if (mods.combatFriend) {
      const friend = neighborsOf(g, unit.q, unit.r).some((n) =>
        unitsAt(g, n.q, n.r).some((o) => o.ownerId === unit.ownerId && isMil(o)),
      );
      if (friend) add("Adjacent ally", Math.round(mods.combatFriend * 100));
    }
    if (opts.otherOwnerId === BARB && mods.combatBarb) {
      add("Vs barbarians", Math.round(mods.combatBarb * 100));
    }
    if (happiness(g, p).total <= RULES.revoltAt) {
      add("Very unhappy", -33);
    }
  }

  const pctTotal = lines.reduce((s, l) => s + l.pct, 0);
  const injuredMult = injuredPenalty(unit.hp);
  if (injuredMult < 1) lines.push({ label: "Injured (" + unit.hp + " HP)", pct: -Math.round((1 - injuredMult) * 100) });

  let spocMult = 1;
  let shortageMult = 1;
  if (p) {
    spocMult = milFactor(p) * hostOf(g, p).quality;
    if (d?.need && usedSupply(g, p, d.need) > supplyOf(g, p, d.need)) {
      shortageMult = 0.5;
      lines.push({ label: (RESOURCES[d.need]?.name ?? d.need) + " shortage", pct: -50 });
    }
  }

  const modFactor = Math.max(0.25, 1 + pctTotal / 100);
  const final = Math.max(1, base * modFactor * injuredMult * spocMult * shortageMult);
  return { base, pctTotal, injuredMult, spocMult, shortageMult, final, lines };
}

export function combatPower(g: Game, unit: Unit, mode: "melee" | "ranged", defending: boolean): number {
  return combatBreakdown(g, unit, { mode, defending }).final;
}

export function grantXp(g: Game, u: Unit, amount: number) {
  if (u.ownerId === BARB || amount <= 0) return;
  u.xp = (u.xp ?? 0) + amount;
  u.level ??= 1;
  if (u.xp >= xpForLevel(u.level)) u.promoReady = true;
}

export function availablePromotions(u: Unit): PromoDef[] {
  const def = UNITS[u.kind];
  if (!def || def.cls === "civilian") return [];
  const isRanged = def.ranged > 0 && def.range > 0;
  const grp = isRanged ? "ranged" : "melee";
  return PROMOTIONS.filter((p) => {
    if (u.promo.includes(p.id)) return false;
    if (p.group !== "any" && p.group !== grp) return false;
    if (p.prereqs && !p.prereqs.every((req) => u.promo.includes(req))) return false;
    if (p.anyOf && !p.anyOf.some((req) => u.promo.includes(req))) return false;
    return true;
  });
}

export function promoteUnit(g: Game, u: Unit, promoId: string): string {
  if (!u.promoReady) return "No promotion ready.";
  const avail = availablePromotions(u);
  const pick = avail.find((p) => p.id === promoId);
  if (!pick) return "Promotion not available.";
  u.promo.push(pick.id);
  u.level = (u.level ?? 1) + 1;
  u.xp = Math.max(u.xp ?? 0, xpForLevel(u.level - 1));
  u.promoReady = (u.xp ?? 0) >= xpForLevel(u.level);
  if (pick.id === "logistics") u.attacksLeft = Math.max(u.attacksLeft ?? 1, 2);
  const p = playerBy(g, u.ownerId);
  if (p?.isHuman) note(g, (UNITS[u.kind]?.name ?? "Unit") + " promoted: " + pick.name + ".", "good", false);
  return pick.name;
}

export function upgradeUnit(g: Game, u: Unit): string {
  const p = playerBy(g, u.ownerId);
  if (!p) return "No owner.";
  const why = upgradeReason(g, p, u);
  if (why) return why;
  const cur = UNITS[u.kind];
  const next = cur?.upgradeTo ? UNITS[cur.upgradeTo] : null;
  if (!cur || !next) return "No upgrade available.";
  const cost = upgradeCost(cur.id, next.id);
  p.gold -= cost;
  u.kind = next.id;
  u.moves = 0;
  u.acted = true;
  u.marched = true;
  u.fortify = 0;
  if (p.isHuman) note(g, cur.name + " upgraded to " + next.name + " for " + cost + " gold.", "good", false);
  return next.name;
}

function riverPenalty(from: Tile, to: Tile): number {
  const di = dirIndex(from.q - to.q, from.r - to.r);
  if (di >= 0 && to.riverEdges & (1 << di)) return 0.8;
  const di2 = dirIndex(to.q - from.q, to.r - from.r);
  if (di2 >= 0 && from.riverEdges & (1 << di2)) return 0.8;
  return 1;
}

/** -20% attack when a land unit attacks across a river edge, or into or out of a navigable river. */
export function riverAttackPenalty(att: Unit, from: Tile, to: Tile): number {
  const def = UNITS[att.kind];
  if (!def || def.domain !== "land" || att.embarked) return 1;
  if (riverPenalty(from, to) < 1) return 0.8;
  if (isNavigableRiver(from) !== isNavigableRiver(to)) return 0.8;
  return 1;
}

export function attackUnit(g: Game, att: Unit, def: Unit): string {
  if (att.moves < 1) return "No move left.";
  if (!isMil(att)) return "Civilians do not fight.";
  if (!isHostile(g, att.ownerId, def.ownerId)) return "Not an enemy.";
  const ad = UNITS[att.kind];
  const dd = UNITS[def.kind];
  if (!ad || !dd) return "";
  const ranged = ad.ranged > 0 && ad.range > 0;
  const defTile = at(g, def.q, def.r)!;
  if (ranged) {
    const d = dist(att.q, att.r, def.q, def.r);
    if (d > unitRange(att)) return "Out of range.";
    if (!lineOfSight(g, att.q, att.r, def.q, def.r)) return "No line of sight.";
    const as = combatBreakdown(g, att, { mode: "ranged", defending: false, target: def, targetTile: defTile, otherOwnerId: def.ownerId }).final;
    const ds = combatBreakdown(g, def, { mode: "melee", defending: true, target: att, vsRanged: true, otherOwnerId: att.ownerId }).final;
    const dealt = harm(as, ds, g);
    g.combats = (g.combats ?? 0) + 1;
    def.hp -= dealt;
    fx(g, def.q, def.r, `−${dealt}`, "#e25b4a");
    grantXp(g, att, 2);
    if (def.hp > 0) grantXp(g, def, 2);
    att.attacksLeft = Math.max(0, (att.attacksLeft ?? 1) - 1);
    att.moves = att.attacksLeft > 0 ? Math.max(1, att.moves - 1) : 0;
    att.marched = true;
    att.acted = att.attacksLeft <= 0;
    att.fortify = 0;
    att.sleep = false;
    if (def.hp <= 0) {
      eliminateUnit(g, def, att);
    } else if (d === 1 && dd.str > 0) {
      const back = Math.max(4, Math.round(harm(ds, Math.max(1, combatPower(g, att, "melee", true)), g) * 0.5));
      att.hp -= back;
      fx(g, att.q, att.r, `−${back}`, "#e6b15c");
      if (att.hp <= 0) eliminateUnit(g, att, def);
    }
    if (g.units.includes(att)) afterMove(g, att);
    return "Shot fired.";
  }
  if (dist(att.q, att.r, def.q, def.r) > 1) {
    if (!approach(g, att, def.q, def.r)) return "Cannot reach them.";
  }
  if (dist(att.q, att.r, def.q, def.r) !== 1 || att.moves < 1) return "No move left to strike.";
  const to = at(g, def.q, def.r)!;
  const as = combatBreakdown(g, att, { mode: "melee", defending: false, target: def, targetTile: to, otherOwnerId: def.ownerId }).final;
  const ds = combatBreakdown(g, def, { mode: "melee", defending: true, target: att, otherOwnerId: att.ownerId }).final;
  const dealt = harm(as, ds, g);
  g.combats = (g.combats ?? 0) + 1;
  def.hp -= dealt;
  fx(g, def.q, def.r, `−${dealt}`, "#e25b4a");
  grantXp(g, att, 5);
  if (def.hp <= 0) {
    eliminateUnit(g, def, att);
    if (g.units.includes(att)) stepInto(g, att, to);
    att.moves = 0;
    att.marched = true;
  } else {
    grantXp(g, def, 4);
    const back = harm(ds, Math.max(1, as), g);
    att.hp -= back;
    fx(g, att.q, att.r, `−${back}`, "#e6b15c");
    att.moves = 0;
    att.marched = true;
    att.fortify = 0;
    if (att.hp <= 0) eliminateUnit(g, att, def);
  }
  if (g.units.includes(att)) afterMove(g, att);
  return "Struck.";
}

function approach(g: Game, unit: Unit, q: number, r: number): boolean {
  const reach = reachMap(g, unit);
  let best: Tile | null = null;
  let bestSpent = 999;
  for (const n of neighborsOf(g, q, r)) {
    const k = hexKey(n.q, n.r);
    if (!reach.end.has(k)) continue;
    const spent = reach.cost.get(k) ?? 99;
    if (unit.moves - spent < 1) continue;
    if (spent < bestSpent) {
      best = n;
      bestSpent = spent;
    }
  }
  if (!best) return false;
  const path = pathFrom(g, unit, best.q, best.r, reach);
  for (const tile of path) {
    if (!stepInto(g, unit, tile)) break;
  }
  return dist(unit.q, unit.r, q, r) === 1 && unit.moves >= 1;
}

export function lineOfSight(g: Game, q1: number, r1: number, q2: number, r2: number): boolean {
  const n = dist(q1, r1, q2, r2);
  if (n <= 1) return true;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const q = q1 + (q2 - q1) * t;
    const r = r1 + (r2 - r1) * t;
    const s = -q - r;
    let rq = Math.round(q);
    let rr = Math.round(r);
    let rs = Math.round(s);
    const qd = Math.abs(rq - q);
    const rd = Math.abs(rr - r);
    const sd = Math.abs(rs - s);
    if (qd > rd && qd > sd) rq = -rr - rs;
    else if (rd > sd) rr = -rq - rs;
    const tile = at(g, rq, rr);
    if (tile && tile.elev === "mountain") return false;
  }
  return true;
}

export function attackCity(g: Game, att: Unit, city: City): string {
  if (att.moves < 1) return "No move left.";
  if (!isMil(att)) return "Civilians do not siege.";
  if (!isHostile(g, att.ownerId, city.ownerId)) return "Not an enemy city.";
  const ad = UNITS[att.kind];
  if (!ad) return "";
  const ranged = ad.ranged > 0 && ad.range > 0;
  const cs = cityStrength(g, city);
  const cTile = at(g, city.q, city.r)!;
  if (ranged) {
    const d = dist(att.q, att.r, city.q, city.r);
    if (d > unitRange(att)) return "Out of range.";
    if (!lineOfSight(g, att.q, att.r, city.q, city.r)) return "No line of sight.";
    const as = combatBreakdown(g, att, { mode: "ranged", defending: false, targetTile: cTile, vsCity: true, otherOwnerId: city.ownerId }).final;
    const dealt = harm(as, cs, g);
    city.hp = Math.max(0, city.hp - dealt);
    city.attacked = g.turn;
    fx(g, city.q, city.r, `−${dealt}`, "#e25b4a");
    grantXp(g, att, 2);
    att.attacksLeft = Math.max(0, (att.attacksLeft ?? 1) - 1);
    att.moves = att.attacksLeft > 0 ? Math.max(1, att.moves - 1) : 0;
    att.marched = true;
    att.acted = att.attacksLeft <= 0;
    att.fortify = 0;
    if (d === 1) {
      const back = Math.max(4, Math.round(harm(cs * 0.75, Math.max(1, combatPower(g, att, "melee", true)), g)));
      att.hp -= back;
      fx(g, att.q, att.r, `−${back}`, "#e6b15c");
      if (att.hp <= 0) eliminateUnit(g, att);
    }
    if (g.units.includes(att)) afterMove(g, att);
    return city.hp <= 0 ? "The walls are down. Move a unit into the city to capture it." : "The walls shake.";
  }
  if (dist(att.q, att.r, city.q, city.r) > 1) {
    if (!approach(g, att, city.q, city.r)) return "Cannot reach the city.";
  }
  if (!g.units.includes(att)) return "";
  if (dist(att.q, att.r, city.q, city.r) !== 1 || att.moves < 1) return "No move left to storm.";
  const as = combatBreakdown(g, att, { mode: "melee", defending: false, targetTile: cTile, vsCity: true, otherOwnerId: city.ownerId }).final;
  const dealt = harm(as, cs, g);
  city.hp -= dealt;
  city.attacked = g.turn;
  fx(g, city.q, city.r, `−${dealt}`, "#e25b4a");
  grantXp(g, att, 5);
  if (city.hp <= 0) {
    captureCity(g, city, att);
    return "City taken.";
  }
  const back = harm(cs, Math.max(1, as), g);
  att.hp -= back;
  fx(g, att.q, att.r, `−${back}`, "#e6b15c");
  att.moves = 0;
  att.marched = true;
  att.fortify = 0;
  if (att.hp <= 0) eliminateUnit(g, att);
  else afterMove(g, att);
  return "Repulsed.";
}

export function releaseAiGrowth(prev: Player | undefined, city: City) {
  delete city.avoidGrowth;
  const locks = prev?.ai?.growthLocks?.[city.id];
  if (locks && prev?.ai?.growthLocks) {
    city.locks = city.locks.filter((i) => !locks.includes(i));
    delete prev.ai.growthLocks[city.id];
  }
}

function captureCity(g: Game, city: City, att: Unit) {
  const prev = playerBy(g, city.ownerId);
  for (const u of [...unitsAt(g, city.q, city.r)]) {
    if (u.id !== att.id && u.ownerId === city.ownerId) removeUnit(g, u);
  }
  const taker = playerBy(g, att.ownerId);
  const held = city as City & { peopleId?: string; mix?: Record<string, number>; realm?: { mix: Record<string, number> } };
  held.peopleId ??= prev?.tribeId;
  if (held.realm && prev) held.realm.mix[prev.tribeId] = held.realm.mix[prev.tribeId] ?? city.pop;
  releaseAiGrowth(prev, city);
  city.ownerId = att.ownerId;
  const wasCapital = city.capital;
  city.capital = false;
  city.queue = [];
  city.prodBox = 0;
  city.foodBox = 0;
  city.pop = Math.max(1, city.pop - 1);
  city.hp = Math.round(RULES.cityHp * 0.5);
  city.occupied = city.founderId === att.ownerId ? 0 : RULES.occupyTurns;
  for (const t of g.tiles) if (t.cityId === city.id) t.ownerId = att.ownerId;
  att.q = city.q;
  att.r = city.r;
  att.moves = 0;
  att.marched = true;
  if (prev && wasCapital) {
    const next = citiesOf(g, prev.id).sort((a, b) => b.pop - a.pop)[0];
    if (next) {
      next.capital = true;
      prev.capitalId = next.id;
    } else prev.capitalId = null;
  }
  if (taker && !citiesOf(g, taker.id).some((c) => c.capital)) {
    city.capital = true;
    taker.capitalId = city.id;
  }
  note(g, `${city.name} has fallen to ${taker ? civName(taker) : "an enemy"}.`, "war", true);
  if (taker && prev && prev.id !== taker.id && city.founderId !== taker.id) queueJoin(g, taker, prev, city.id);
  if (prev) checkElim(g, prev);
  checkDomination(g);
  if (taker) afterMove(g, att);
}

export function orderUnit(g: Game, unitId: string, q: number, r: number): string {
  const unit = g.units.find((u) => u.id === unitId);
  if (!unit || unit.moves <= 0) return unit ? "No move left." : "";
  if (g.victory && playerBy(g, unit.ownerId)?.isHuman) return "The game is over.";
  const enemy = unitsAt(g, q, r).find((u) => u.id !== unit.id && isMil(u) && isHostile(g, unit.ownerId, u.ownerId));
  if (enemy) return attackUnit(g, unit, enemy);
  const city = cityAt(g, q, r);
  if (city && city.ownerId !== unit.ownerId && isHostile(g, unit.ownerId, city.ownerId)) return attackCity(g, unit, city);
  if (unit.q === q && unit.r === r) return "";
  const dest = at(g, q, r);
  if (dest && foreignGround(g, unit, dest)) {
    const owner = playerBy(g, dest.ownerId!);
    return `${owner ? civName(owner) : "That realm"} has not opened its borders, and you are not at war.`;
  }
  const foreignCity = cityAt(g, q, r);
  if (foreignCity && foreignCity.ownerId !== unit.ownerId && !isHostile(g, unit.ownerId, foreignCity.ownerId)) {
    return `${foreignCity.name} is a foreign city. Open borders may let a unit pass through. It may not stop there.`;
  }
  if (dest && !canEnd(g, unit, dest) && reachMap(g, unit).end.has(hexKey(q, r)) === false) {
    /* travel may still step closer */
  }
  const msg = travel(g, unit, q, r);
  if (unit.q === q && unit.r === r) {
    unit.gotoQ = undefined;
    unit.gotoR = undefined;
  } else if (msg === "On the way." || msg === "The way is blocked." || msg === "No way through.") {
    unit.gotoQ = q;
    unit.gotoR = r;
  }
  return msg;
}

function travel(g: Game, unit: Unit, q: number, r: number): string {
  const reach = reachMap(g, unit);
  let path: Tile[] = [];
  if (reach.end.has(hexKey(q, r))) path = pathFrom(g, unit, q, r, reach);
  else path = astar(g, unit, q, r) ?? [];
  if (!path.length) {
    let steps = 0;
    while (unit.moves > 0 && (unit.q !== q || unit.r !== r)) {
      let best: Tile | null = null;
      let bd = dist(unit.q, unit.r, q, r);
      for (const n of neighborsOf(g, unit.q, unit.r)) {
        if (!passable(g, unit, n) || blocked(g, unit, n) || !canEnd(g, unit, n)) continue;
        const d = dist(n.q, n.r, q, r);
        if (d < bd) {
          bd = d;
          best = n;
        }
      }
      if (!best || !stepInto(g, unit, best)) break;
      steps += 1;
    }
    if (steps) afterMove(g, unit);
    if (!steps) return "No way through.";
    if (unit.q === q && unit.r === r) return "Moved.";
    return "On the way.";
  }
  let steps = 0;
  for (const tile of path) {
    if (unit.moves <= 0) break;
    if (!stepInto(g, unit, tile)) break;
    steps += 1;
  }
  while (unit.moves > 0 && (unit.q !== q || unit.r !== r)) {
    const again = astar(g, unit, q, r) ?? [];
    const next = again[0];
    if (!next || !stepInto(g, unit, next)) break;
    steps += 1;
  }
  if (steps) afterMove(g, unit);
  if (!steps) return "The way is blocked.";
  if (unit.q === q && unit.r === r) return "Moved.";
  return "On the way.";
}

export function workerBusy(g: Game, u: Unit): boolean {
  if (u.kind !== "worker") return false;
  return g.tiles.some((t) => t.job?.unitId === u.id);
}

export function needsOrders(g: Game, u: Unit): boolean {
  if (u.ownerId === BARB || u.moves <= 0 || u.sleep || u.fortify > 0 || u.acted) return false;
  if (u.gotoQ !== undefined && u.gotoR !== undefined) return false;
  if (workerBusy(g, u)) return false;
  if (u.kind === "worker" && u.auto) return false;
  return true;
}

export function doFortify(unit: Unit) {
  unit.fortify = Math.max(1, unit.fortify);
  unit.moves = 0;
  unit.sleep = false;
  unit.marched = false;
  unit.acted = true;
}

export function doSleep(unit: Unit) {
  unit.sleep = true;
  unit.moves = 0;
  unit.fortify = 0;
  unit.marched = false;
  unit.acted = true;
}

export function doWake(unit: Unit) {
  unit.sleep = false;
  unit.fortify = 0;
  unit.acted = false;
}

export function doSkip(unit: Unit) {
  unit.moves = 0;
  unit.marched = false;
  unit.acted = true;
}

export function disband(g: Game, unit: Unit) {
  const p = playerBy(g, unit.ownerId);
  removeUnit(g, unit);
  if (p?.isHuman) note(g, `${UNITS[unit.kind]?.name ?? "Unit"} disbanded.`, "info", false);
}

export function foundCity(g: Game, unit: Unit): string {
  if (unit.kind !== "settler") return "Only a settler founds a city.";
  if (unit.moves < 1) return "No move left.";
  const tile = at(g, unit.q, unit.r);
  const p = playerBy(g, unit.ownerId);
  if (!tile || !p) return "Cannot found here.";
  if (!canFoundTerrain(tile)) return "This ground will not hold a city.";
  if (!cityDistanceOk(g, tile.q, tile.r)) return "Too close to another city.";
  const used = new Set(g.cities.map((c) => c.name));
  const list = tribeOf(p)?.cities ?? CIV_BY[p.civId]?.cities ?? ["Colony"];
  const name = list.find((n) => !used.has(n)) ?? `Colony ${g.cities.length + 1}`;
  const first = citiesOf(g, p.id).length === 0;
  const city: City = {
    id: uid(g),
    name,
    ownerId: p.id,
    founderId: p.id,
    q: tile.q,
    r: tile.r,
    pop: RULES.foundingPop,
    foodBox: 0,
    prodBox: 0,
    cultureBox: 0,
    claims: 0,
    queue: [],
    buildings: [],
    locks: [],
    focus: "balance",
    hp: RULES.cityHp,
    founded: g.turn,
    capital: first || !p.capitalId,
    originalCapital: first,
    occupied: 0,
    attacked: -1,
    worked: [],
    riot: 0,
    feudal: false,
    charter: "core",
    strain: 0,
  };
  if (tile.feature === "forest" || tile.feature === "jungle" || tile.feature === "marsh") tile.feature = "none";
  tile.improvement = null;
  tile.job = null;
  tile.ownerId = p.id;
  tile.cityId = city.id;
  const born = city as City & { peopleId?: string; realm?: { mix: Record<string, number>; tenure: "free" } };
  born.peopleId = p.tribeId;
  born.realm = { mix: { [p.tribeId]: city.pop }, tenure: "free" };
  g.cities.push(city);
  for (const n of neighborsOf(g, tile.q, tile.r)) {
    if (n.ownerId || n.terrain === "ocean" || n.feature === "ice") continue;
    n.ownerId = p.id;
    n.cityId = city.id;
  }
  if (city.capital) p.capitalId = city.id;
  if (first) p.originalCapitalId = city.id;
  removeUnit(g, unit);
  assign(g, city);
  recomputeVision(g, p);
  updateContacts(g, p);
  note(g, `${name} is founded.`, "good", p.isHuman);
  const nearRiver = !!tile.riverEdges || neighborsOf(g, tile.q, tile.r).some((n) => !!n.riverEdges);
  if (p.isHuman && nearRiver && !p.riverGoalPaid) {
    p.riverGoalPaid = true;
    p.gold += 10;
    note(g, "Settle near a river: +10 gold.", "gold", true);
  }
  checkDomination(g);
  return name;
}

export function startJob(g: Game, unit: Unit, kind: string): string {
  if (unit.kind !== "worker") return "Only a worker builds.";
  if (unit.moves < 1) return "No move left.";
  const p = playerBy(g, unit.ownerId);
  const tile = at(g, unit.q, unit.r);
  if (!p || !tile) return "Nothing here.";
  const opt = legalJobs(g, p, tile).find((j) => j.id === kind);
  if (!opt) return "That will not work on this tile.";
  if (opt.locked) return `Requires ${opt.locked}.`;
  tile.job = { kind, left: opt.turns, unitId: unit.id };
  unit.moves = 0;
  unit.marched = true;
  unit.acted = true;
  unit.fortify = 0;
  unit.sleep = false;
  return `${opt.name} will take ${opt.turns} turns.`;
}

export function doPillage(g: Game, unit: Unit): string {
  if (!isMil(unit) || unit.moves < 1) return "Cannot pillage.";
  const tile = at(g, unit.q, unit.r);
  if (!tile) return "";
  if (!tile.ownerId || !isHostile(g, unit.ownerId, tile.ownerId)) return "Nothing hostile to ruin.";
  if (tile.improvement && !tile.pillaged) tile.pillaged = true;
  else if (tile.road) tile.road = false;
  else return "Nothing left to pillage.";
  unit.hp = Math.min(100, unit.hp + 22);
  unit.moves = 0;
  unit.marched = true;
  const p = playerBy(g, unit.ownerId);
  if (p) p.gold += 8;
  return "Pillaged.";
}

export function embarkTile(g: Game, unit: Unit): Tile | null {
  const from = at(g, unit.q, unit.r);
  const def = UNITS[unit.kind];
  if (!from || !def || def.domain !== "land" || isWater(from) || unit.moves < 1) return null;
  const p = playerBy(g, unit.ownerId);
  if (!p || !hasTech(p, "optics")) return null;
  for (const t of neighborsOf(g, unit.q, unit.r)) {
    if ((!isWater(t) && !isNavigableRiver(t)) || t.terrain === "ocean") continue;
    if (!passable(g, unit, t) || !canEnd(g, unit, t)) continue;
    return t;
  }
  return null;
}

export function doEmbark(g: Game, unit: Unit): string {
  const tile = embarkTile(g, unit);
  if (!tile) return "No coast to embark.";
  return orderUnit(g, unit.id, tile.q, tile.r);
}

export function doRaid(g: Game, unit: Unit): string {
  if (!isMil(unit) || unit.moves < 1) return "Cannot raid.";
  let hit: { routeId: string; city: City } | null = null;
  const near = [at(g, unit.q, unit.r), ...neighborsOf(g, unit.q, unit.r)].filter((t): t is Tile => !!t);
  for (const t of near) {
    const city = cityAt(g, t.q, t.r);
    if (!city || !isHostile(g, unit.ownerId, city.ownerId)) continue;
    const route = g.routes.find((r) => r.left > 0 && (r.fromId === city.id || r.toId === city.id));
    if (route) hit = { routeId: route.id, city };
  }
  if (!hit) return "No caravan in reach.";
  g.routes = g.routes.filter((r) => r.id !== hit!.routeId);
  const p = playerBy(g, unit.ownerId);
  const gain = RULES.raidGold + Math.round(p ? p.inflation / 5 : 0);
  if (p) p.gold += gain;
  unit.moves = 0;
  unit.marched = true;
  if (p?.isHuman) note(g, `A caravan into ${hit.city.name} was plundered. +${gain} gold.`, "gold", true);
  return "Plundered.";
}

export function queueReason(g: Game, p: Player, city: City, item: QueueItem): string | null {
  if (city.ownerId !== p.id) return "Not your city.";
  if (city.queue.some((q) => q.kind === item.kind && q.id === item.id)) return "Already queued.";
  if (item.kind === "unit") {
    const u = UNITS[item.id];
    if (!u || !u.build) return "Unknown unit.";
    if (u.tech && !hasTech(p, u.tech)) return `Requires ${TECH_BY[u.tech]?.name ?? u.tech}.`;
    if (u.domain === "sea" && !isPortCity(g, city)) return "No harbor. Needs the coast or a navigable river.";
    if (item.id === "settler" && happiness(g, p).total <= RULES.revoltAt) return "Very unhappy: cannot build Settlers.";
    if (u.cls !== "civilian" && !hostRoom(g, p, u.id)) {
      const host = hostOf(g, p);
      return `Host full (${formatMen(host.fielded)} / ${formatMen(host.cap)}, ${host.label.toLowerCase()}).`;
    }
    return null;
  }
  const b = BLDG_BY[item.id];
  if (!b) return "Unknown work.";
  if (!hasTech(p, b.tech)) return `Requires ${TECH_BY[b.tech]?.name ?? b.tech}.`;
  if (b.project) {
    if (!city.capital) return "Only the capital can build this.";
    return null;
  }
  if (city.buildings.includes(b.id)) return "Already built.";
  if (b.wonder && g.wonders[b.id]) return "Already raised elsewhere.";
  if (b.river) {
    const t = at(g, city.q, city.r);
    if (!t?.riverEdges) return "Requires a river.";
  }
  if (b.needs && !city.buildings.includes(b.needs)) return `Requires a ${BLDG_BY[b.needs]?.name ?? b.needs}.`;
  if (b.nearRes) {
    const near = g.tiles.some((t) => dist(t.q, t.r, city.q, city.r) <= 3 && !!t.resource && b.nearRes!.includes(t.resource) && revealed(p, t.resource));
    if (!near) return `Requires ${b.nearRes.map((id) => RESOURCES[id]?.name ?? id).join(" or ")} within 3 tiles.`;
  }
  if (item.id === "settler" && happiness(g, p).total <= RULES.revoltAt) return "Very unhappy: cannot build Settlers.";
  if (b.coast && !neighborsOf(g, city.q, city.r).some((t) => t.terrain === "coast" || t.terrain === "ocean")) return "Requires the coast.";
  return null;
}

export function enqueue(g: Game, p: Player, city: City, item: QueueItem): string {
  const why = queueReason(g, p, city, item);
  if (why) return why;
  city.queue.push(item);
  return "Queued.";
}

export function dequeue(city: City, index: number) {
  city.queue.splice(index, 1);
}

export function buyItem(g: Game, p: Player, city: City, item: QueueItem): string {
  const why = queueReason(g, p, city, item);
  if (why) return why;
  if (item.kind === "bldg" && BLDG_BY[item.id]?.wonder) return "Wonders are not for sale.";
  if (item.kind === "project") return "The Engine is not for sale.";
  if (item.kind === "unit" && item.id === "settler" && city.pop < 2) return "A settler costs a citizen. The city must grow first.";
  if (item.kind === "unit") {
    const need = UNITS[item.id]?.need;
    if (need && usedSupply(g, p, need) + 1 > supplyOf(g, p, need)) return `No spare ${RESOURCES[need]?.name ?? need}.`;
  }
  const cost = goldCost(g, p, item);
  if (p.gold < cost) return "The treasury is short.";
  p.gold -= cost;
  const head = city.queue[0];
  if (head && head.kind === item.kind && head.id === item.id) city.queue.shift();
  complete(g, p, city, item);
  return "Bought.";
}

function complete(g: Game, p: Player, city: City, item: QueueItem) {
  if (item.kind === "unit") {
    const def = UNITS[item.id];
    if (!def) return;
    if (item.id === "settler") {
      if (city.pop < 2) {
        city.queue.unshift(item);
        return;
      }
      city.pop -= 1;
    }
    const need = def.need;
    if (need && usedSupply(g, p, need) + 1 > supplyOf(g, p, need)) {
      if (item.id === "settler") city.pop += 1;
      city.queue.unshift(item);
      if (p.isHuman) note(g, `${def.name} waits on ${RESOURCES[need]?.name ?? need}.`, "bad", true);
      return;
    }
    const spawned = spawnUnit(g, p.id, item.id, city.q, city.r);
    if (!spawned) {
      if (item.id === "settler") city.pop += 1;
      p.gold += Math.round(def.cost / 2);
      if (p.isHuman) note(g, `No room for the ${def.name}. Half the cost returned.`, "bad", true);
      return;
    }
    if (def.cls !== "civilian") {
      let xp = 0;
      for (const bid of city.buildings) xp += BLDG_BY[bid]?.xpBonus ?? 0;
      if (xp > 0) grantXp(g, spawned, xp);
    }
    spawned.moves = Math.max(spawned.moves, def.moves);
    spawned.acted = false;
    if (p.isHuman) note(g, `${city.name} trains a ${def.name}.`, "good", true);
    return;
  }
  const b = BLDG_BY[item.id];
  if (!b) return;
  if (b.wonder && g.wonders[b.id]) {
    p.gold += Math.round(b.cost * 0.45);
    if (p.isHuman) note(g, `${b.name} was finished elsewhere. Hammers became gold.`, "bad", true);
    return;
  }
  if (b.wonder) g.wonders[b.id] = city.id;
  if (!b.project && !city.buildings.includes(b.id)) city.buildings.push(b.id);
  if (b.onComplete === "worker") spawnUnit(g, p.id, "worker", city.q, city.r);
  if (b.onComplete === "freeTech") grantFreeTech(g, p);
  if (b.onComplete === "freePolicy") {
    p.freePolicy = true;
    if (p.isHuman) note(g, "The Oracle grants a free policy.", "good", true);
  }
  if (b.onComplete === "engine" && g.turn < 266) {
    city.queue.unshift(item);
    city.prodBox = Math.max(0, city.prodBox);
    if (p.isHuman) note(g, "The Continuity Engine waits for the modern age.", "info", true);
    return;
  }
  if (b.onComplete === "engine" && g.turn < 300) {
    if (p.isHuman) note(g, "The Continuity Engine is built. The game continues to turn 300.", "good", true);
    return;
  }
  if (b.onComplete === "engine") {
    g.victory = {
      kind: "science",
      winnerId: p.id,
      text: `${civName(p)} completes the Continuity Engine.`,
    };
  }
  if (p.isHuman) note(g, `${city.name} completes ${b.name}.`, b.wonder || b.project ? "good" : "info", true);
  else if (b.wonder) {
    const you = g.players.find((o) => o.isHuman);
    const met = !!you && (you.id === p.id || you.met.includes(p.id));
    note(g, met ? `${civLabel(p)} ${civVerb(p, "completes", "complete")} ${b.name}.` : `${b.name} has been completed in a far-off land.`, "info", true);
  }
}

function grantFreeTech(g: Game, p: Player) {
  let id = p.research;
  if (!id) {
    const opts = Object.values(TECH_BY)
      .filter((t) => t.cost > 0 && !p.techs.includes(t.id) && t.prereqs.every((r) => p.techs.includes(r)))
      .sort((a, b) => a.cost - b.cost);
    id = opts[0]?.id ?? null;
  }
  if (!id) {
    note(g, "The Great Library: no technology left to gain.", "info", p.isHuman);
    return;
  }
  if (p.research === id) {
    p.storedScience += p.progress[id] ?? 0;
    p.progress[id] = 0;
    p.research = null;
  }
  grantTech(g, p, id);
}

export function spawnUnit(g: Game, ownerId: string, kind: string, q: number, r: number): Unit | null {
  const def = UNITS[kind];
  if (!def) return null;
  const spots = [at(g, q, r), ...neighborsOf(g, q, r)].filter((t): t is Tile => !!t);
  for (const tile of spots) {
    const ghost: Unit = {
      id: "ghost",
      kind,
      ownerId,
      q: tile.q,
      r: tile.r,
      hp: 100,
      moves: 0,
      acted: false,
      fortify: 0,
      sleep: false,
      promo: [],
      embarked: false,
      marched: false,
    };
    if (!passable(g, ghost, tile) || !canEnd(g, ghost, tile)) continue;
    const unit: Unit = { ...ghost, id: uid(g), moves: Math.max(1, def.moves), acted: false };
    g.units.push(unit);
    return unit;
  }
  return null;
}

export function setResearch(g: Game, p: Player, id: string): string {
  const tech = TECH_BY[id];
  if (!tech || tech.cost <= 0) return "Unknown.";
  if (p.techs.includes(id)) return "Already known.";
  if (!tech.prereqs.every((r) => p.techs.includes(r))) return "Missing a prerequisite.";
  p.research = id;
  if (p.storedScience > 0) {
    p.progress[id] = (p.progress[id] ?? 0) + p.storedScience;
    p.storedScience = 0;
  }
  tickResearch(g, p, 0);
  return tech.name;
}

function tickResearch(g: Game, p: Player, science: number) {
  if (!p.research) {
    p.storedScience += science;
    return;
  }
  const id = p.research;
  const tech = TECH_BY[id];
  if (!tech) return;
  p.progress[id] = (p.progress[id] ?? 0) + science;
  if (p.progress[id] >= tech.cost) {
    p.storedScience += p.progress[id] - tech.cost;
    p.progress[id] = 0;
    p.research = null;
    grantTech(g, p, id);
  }
}

function grantTech(g: Game, p: Player, id: string) {
  if (p.techs.includes(id)) return;
  p.techs.push(id);
  const tech = TECH_BY[id];
  const bits: string[] = [...(tech?.extras ?? []).map((e) => e.replace(/^Reveals /, ""))];
  for (const u of Object.values(UNITS)) if (u.tech === id && u.build) bits.push(u.name);
  for (const b of Object.values(BLDG_BY)) if (b.tech === id) bits.push(b.name);
  const extra = bits.length ? ` Unlocks ${bits.join(", ")}.` : "";
  note(g, `${tech?.name ?? id} researched.${extra}`, "good", p.isHuman);
}

export function adoptPolicy(g: Game, p: Player, id: string): string {
  const pol = POLICY_BY[id];
  if (!pol) return "Unknown policy.";
  if (p.policies.includes(id)) return "Already adopted.";
  if (pol.finisher) return "That policy cannot be bought.";
  const lock = treeLockReason(g, p, pol.tree);
  if (lock) return lock;
  if (!pol.opener && !p.policies.includes(pol.tree)) return "Open the tree first.";
  const n = p.policies.filter((x) => !POLICY_BY[x]?.finisher).length;
  const cost = p.freePolicy ? 0 : policyCost(n);
  if (p.culture < cost) return "Not enough culture.";
  if (pol.opener && !canLegislate(p)) return "A regency will not let you change the creed.";
  const creedNote = onCreed(p, !!pol.opener, pol.tree);
  p.culture -= cost;
  if (p.freePolicy) p.freePolicy = false;
  p.policies.push(id);
  if (creedNote) note(g, creedNote, "bad", p.isHuman);
  for (const m of pol.mods) {
    if (m.k === "freeWorker") {
      const cap = capitalOf(g, p);
      if (cap) spawnUnit(g, p.id, "worker", cap.q, cap.r);
    }
    if (m.k === "freeSettler") {
      const cap = capitalOf(g, p);
      if (cap) spawnUnit(g, p.id, "settler", cap.q, cap.r);
    }
  }
  maybeFinish(g, p);
  note(g, `Policy: ${pol.name}.`, "good", p.isHuman);
  return pol.name;
}

function maybeFinish(g: Game, p: Player) {
  for (const tree of TREES.map((t) => t.id)) {
    if (p.policies.some((id) => POLICY_BY[id]?.tree === tree && POLICY_BY[id]?.finisher)) continue;
    const owned = p.policies.filter((id) => POLICY_BY[id]?.tree === tree && !POLICY_BY[id]?.finisher);
    if (!owned.some((id) => POLICY_BY[id]?.opener) || owned.length < 3) continue;
    const fin = POLICIES.find((x) => x.tree === tree && x.finisher);
    if (!fin) continue;
    p.policies.push(fin.id);
    for (const m of fin.mods) {
      if (m.k === "freeSettler" || m.k === "freeWorker") {
        const cap = capitalOf(g, p);
        if (cap) spawnUnit(g, p.id, m.k === "freeSettler" ? "settler" : "worker", cap.q, cap.r);
      }
    }
    note(g, `${fin.name} closes the tree.`, "good", p.isHuman);
  }
}

export function choosePantheon(g: Game, p: Player, id: string): string {
  if (p.pantheon) return "A pantheon is already founded.";
  if (p.faith < RULES.pantheonFaith) return "Not enough faith.";
  if (!PANTHEON_OK(id)) return "Unknown rite.";
  p.pantheon = id;
  p.promptedFaith = true;
  const rite = PANTHEONS.find((x) => x.id === id);
  note(g, `Pantheon: ${rite?.name ?? id}.`, "good", p.isHuman);
  return rite?.name ?? id;
}

function PANTHEON_OK(id: string): boolean {
  return ["sunFestival", "godOfCraft", "huntress", "openSky", "sacredPath", "oralTradition", "messenger", "hearth", "riverRites"].includes(id);
}

function lawCtx(g: Game, p: Player) {
  const cities = citiesOf(g, p.id);
  const cap = capitalOf(g, p);
  const fed = cap ? cityReport(g, p, cap).surplus >= 0 : false;
  const ctx = orderCtx(g, p, cities, fed);
  const host = hostOf(g, p);
  ctx.strain = host.cap > 0 ? host.fielded / host.cap : 0;
  return ctx;
}

function pushLaw(g: Game, p: Player, patch: Parameters<typeof lawOpposition>[2]): string | null {
  if (!canLegislate(p)) return "A regency is in power. You cannot change laws.";
  const blocked = hostileBlock(p, "law");
  if (blocked) return blocked;
  const opp = lawOpposition(p, lawCtx(g, p), patch);
  applyLawShock(p, opp.hit, opp.names);
  if (opp.hit > 0 && p.isHuman) note(g, opp.line, "bad", true);
  return null;
}

export function setTax(g: Game, p: Player, tax: Tax): string {
  if (p.tax === tax) return "Already the law.";
  if (g.turn < p.taxLock) return `The assessors need ${p.taxLock - g.turn} more turns.`;
  const blocked = pushLaw(g, p, { tax });
  if (blocked) return blocked;
  p.tax = tax;
  p.order.lawAge.tax = 0;
  p.taxLock = g.turn + RULES.lockTurns;
  p.reform = Math.max(p.reform, RULES.reformTurns);
  note(g, `Tax is now ${tax}.`, "gold", p.isHuman);
  return "Done.";
}

export function setStance(g: Game, p: Player, stance: Stance): string {
  if (p.stance === stance) return "Already the standard.";
  if (g.turn < p.stanceLock) return `The mint needs ${p.stanceLock - g.turn} more turns.`;
  const blocked = pushLaw(g, p, { stance });
  if (blocked) return blocked;
  p.stance = stance;
  p.order.lawAge.stance = 0;
  p.stanceLock = g.turn + RULES.lockTurns;
  p.reform = Math.max(p.reform, RULES.reformTurns);
  note(g, `Currency stance set to ${stance}.`, "info", false);
  return "Done.";
}

export function setVice(g: Game, p: Player, vice: Player["order"]["vice"]): string {
  if (p.order.vice === vice) return "Already the custom.";
  if (g.turn < p.order.viceLock) return `The censors need ${p.order.viceLock - g.turn} more turns.`;
  const blocked = pushLaw(g, p, { vice });
  if (blocked) return blocked;
  p.order.vice = vice;
  p.order.lawAge.vice = 0;
  p.order.viceLock = g.turn + RULES.lockTurns;
  p.reform = Math.max(p.reform, RULES.reformTurns);
  note(g, `Vice is now ${vice}.`, "info", p.isHuman);
  return "Done.";
}

export function setMuster(g: Game, p: Player, muster: Player["order"]["muster"]): string {
  if (p.order.muster === muster) return "The host is already raised that way.";
  if (g.turn < p.order.musterLock) return `The muster rolls need ${p.order.musterLock - g.turn} more turns.`;
  const blocked = pushLaw(g, p, {});
  if (blocked) return blocked;
  const names = muster === "mass" ? ["Nobles"] : ["Commons"];
  applyLawShock(p, muster === "mass" ? 8 : 6, names);
  p.order.muster = muster;
  p.order.lawAge.muster = 0;
  p.order.musterLock = g.turn + RULES.lockTurns;
  note(g, muster === "mass" ? "Mass levy adopted." : "Elite muster adopted.", "war", p.isHuman);
  shedHost(g, p, (id) => {
    const u = g.units.find((x) => x.id === id);
    if (u) removeUnit(g, u);
  });
  return "Done.";
}

export function buyFavor(g: Game, p: Player, id: "nobles" | "clergy" | "merchants" | "commons"): string {
  const res = appease(p, id);
  if (!res.ok) return res.text;
  note(g, res.text, "gold", p.isHuman);
  return res.text;
}

export function restoreTheWrit(g: Game, p: Player): string {
  const res = restoreWrit(p);
  if (!res.ok) return res.text;
  for (const c of citiesOf(g, p.id)) c.feudal = false;
  note(g, res.text, "good", p.isHuman);
  return res.text;
}

export function borrow(g: Game, p: Player): string {
  if (!hasTech(p, "currency")) return "Bonds wait on Currency.";
  if (p.debt + RULES.bond > RULES.debtCap) return "Debt limit reached.";
  p.gold += RULES.bond;
  p.debt += RULES.bond;
  note(g, `Bond issued for ${RULES.bond} gold.`, "gold", p.isHuman);
  return "Bond sold.";
}

export function repay(g: Game, p: Player): string {
  const amt = Math.min(RULES.repay, p.debt, p.gold);
  if (amt <= 0) return "Nothing to repay.";
  p.gold -= amt;
  p.debt -= amt;
  note(g, `Retired ${amt} of debt.`, "gold", p.isHuman);
  return "Retired.";
}

export function tradeSlots(g: Game, p: Player): number {
  if (!hasTech(p, "pottery")) return 0;
  let n = 1;
  for (const c of citiesOf(g, p.id)) {
    if (c.buildings.includes("market")) n += 1;
    if (c.buildings.includes("colossus")) n += 1;
  }
  return n;
}

export function establishRoute(g: Game, p: Player, fromId: string, toId: string, mode: "food" | "prod"): string {
  if (!hasTech(p, "pottery")) return "Trade waits on Pottery.";
  const from = g.cities.find((c) => c.id === fromId);
  const to = g.cities.find((c) => c.id === toId);
  if (!from || !to || from.id === to.id) return "Pick two cities.";
  if (from.ownerId !== p.id) return "The caravan must start in your city.";
  const used = g.routes.filter((r) => r.ownerId === p.id && r.left > 0).length;
  if (used >= tradeSlots(g, p)) return "No free caravan.";
  if (g.routes.some((r) => r.left > 0 && r.fromId === fromId && r.toId === toId)) return "That pair is already linked.";
  const other = playerBy(g, to.ownerId);
  if (other && other.id !== p.id && p.warWith.includes(other.id)) return "You are at war.";
  const d = dist(from.q, from.r, to.q, to.r);
  const coastal = (c: City) => neighborsOf(g, c.q, c.r).some((t) => t.terrain === "coast" || t.terrain === "ocean");
  let sea = false;
  if (d <= RULES.tradeRange) sea = false;
  else if (d <= RULES.seaRange && hasTech(p, "sailing") && coastal(from) && coastal(to)) sea = true;
  else return "Too far for the caravans you have.";
  const route = {
    id: uid(g),
    ownerId: p.id,
    fromId,
    toId,
    left: RULES.tradeTurns,
    food: 0,
    prod: 0,
    baseGold: 0,
    science: 0,
    tourism: 0,
    sea,
  };
  if (to.ownerId === p.id) {
    const bonus = 3 + Math.floor(from.pop / 2);
    if (mode === "prod") route.prod = bonus;
    else route.food = bonus;
  } else {
    route.baseGold = 3 + Math.floor((from.pop + to.pop) / 2);
    const known = other ? other.techs.filter((t) => !p.techs.includes(t)).length : 0;
    route.science = 1 + Math.min(3, known);
    route.tourism = 1;
  }
  g.routes.push(route);
  if (other && other.id !== p.id) {
    updateContacts(g, p);
    updateContacts(g, other);
  }
  if (p.isHuman) note(g, `Caravan: ${from.name} to ${to.name}.`, "gold", true);
  return "The caravan is on the road.";
}

export function cancelRoute(g: Game, p: Player, routeId: string) {
  g.routes = g.routes.filter((r) => !(r.id === routeId && r.ownerId === p.id));
}

export function proposeDeal(g: Game, from: Player, to: Player, spec: DealSpec): string {
  if (!from.met.includes(to.id)) return "You have not met.";
  if (spec.goldGive < 0 || spec.goldAsk < 0) return "No.";
  if (spec.goldGive > from.gold) return "You cannot pay that.";
  if (spec.goldAsk > to.gold + 1) return "They cannot pay that.";
  if (from.warWith.includes(to.id) && !spec.peace && (spec.luxGive || spec.luxGet || spec.borders || spec.goldGive || spec.goldAsk)) {
    return "Settle the war before the trade.";
  }
  if (spec.luxGive && (luxuryCopies(g, from)[spec.luxGive] ?? 0) < 1) return "You do not have that resource.";
  if (spec.luxGet && (luxuryCopies(g, to)[spec.luxGet] ?? 0) < 1) return "They do not have that resource.";
  const score = scoreDeal(g, to, from, spec);
  if (score < -8) return "They refuse.";
  applyDeal(g, from, to, spec);
  note(g, `A deal is struck with ${civName(to)}.`, "gold", from.isHuman || to.isHuman);
  return "They accept.";
}

function scoreDeal(g: Game, who: Player, other: Player, spec: DealSpec): number {
  let v = spec.goldGive - spec.goldAsk * 1.25;
  if (spec.luxGive) {
    const have = (luxuryCopies(g, who)[spec.luxGive] ?? 0) > 0;
    v += have ? 35 : 170;
  }
  if (spec.luxGet) {
    const copies = luxuryCopies(g, who)[spec.luxGet] ?? 0;
    v -= copies > 1 ? 75 : 230;
  }
  if (spec.peace && who.warWith.includes(other.id)) {
    const ratio = powerSafe(g, who) / powerSafe(g, other);
    if (ratio < 0.85) v += 190;
    else if (ratio > 1.35) v -= 170;
    else v += 25;
  }
  if (spec.borders) {
    if (who.civId === "francia") v += 18;
    if (who.civId === "muscovy") v -= 16;
  }
  const op = who.opinion[other.id] ?? 0;
  if (op < -30) v -= 40;
  if (op > 20) v += 12;
  return v;
}

function powerSafe(g: Game, p: Player): number {
  return Math.max(8, power(g, p));
}

function applyDeal(g: Game, from: Player, to: Player, spec: DealSpec) {
  from.gold -= spec.goldGive;
  to.gold += spec.goldGive;
  if (to.gold >= spec.goldAsk) {
    to.gold -= spec.goldAsk;
    from.gold += spec.goldAsk;
  }
  if (spec.luxGive) {
    from.luxDeals.push({ otherId: to.id, res: spec.luxGive, turns: 25, dir: "give" });
    to.luxDeals.push({ otherId: from.id, res: spec.luxGive, turns: 25, dir: "get" });
  }
  if (spec.luxGet) {
    to.luxDeals.push({ otherId: from.id, res: spec.luxGet, turns: 25, dir: "give" });
    from.luxDeals.push({ otherId: to.id, res: spec.luxGet, turns: 25, dir: "get" });
  }
  if (spec.peace && from.warWith.includes(to.id)) makePeace(g, from, to);
  if (spec.borders) {
    from.grantsOB[to.id] = g.turn + 25;
    to.grantsOB[from.id] = g.turn + 25;
  }
  from.opinion[to.id] = (from.opinion[to.id] ?? 0) + 5;
  to.opinion[from.id] = (to.opinion[from.id] ?? 0) + 5;
}

export function makePeace(g: Game, a: Player, b: Player) {
  a.warWith = a.warWith.filter((id) => id !== b.id);
  b.warWith = b.warWith.filter((id) => id !== a.id);
  const until = g.turn + 10;
  a.truceUntil[b.id] = until;
  b.truceUntil[a.id] = until;
  g.demands = (g.demands ?? []).filter((d) => !((d.fromId === a.id && d.toId === b.id) || (d.fromId === b.id && d.toId === a.id)));
  note(g, `${civLabel(a)} and ${civLabel(b)} make peace.`, "info", true);
}

export function declareWar(g: Game, a: Player, b: Player): string {
  if (a.warWith.includes(b.id)) return "Already at war.";
  if ((a.truceUntil[b.id] ?? 0) > g.turn) return "A truce still holds.";
  a.warWith.push(b.id);
  if (!b.warWith.includes(a.id)) b.warWith.push(a.id);
  a.warTurns[b.id] = 0;
  b.warTurns[a.id] = 0;
  a.opinion[b.id] = (a.opinion[b.id] ?? 0) - 35;
  b.opinion[a.id] = (b.opinion[a.id] ?? 0) - 55;
  a.order.legitimacy = Math.max(0, a.order.legitimacy - 8);
  a.order.consent = Math.max(0, a.order.consent - 6);
  g.routes = g.routes.filter((r) => {
    const from = g.cities.find((c) => c.id === r.fromId);
    const to = g.cities.find((c) => c.id === r.toId);
    if (!from || !to) return false;
    const cross = (from.ownerId === a.id && to.ownerId === b.id) || (from.ownerId === b.id && to.ownerId === a.id);
    return !cross;
  });
  a.luxDeals = a.luxDeals.filter((d) => d.otherId !== b.id);
  b.luxDeals = b.luxDeals.filter((d) => d.otherId !== a.id);
  note(g, `${civLabel(a)} ${civVerb(a, "declares", "declare")} war on ${civLabel(b)}.`, "war", true);
  const humanSide = a.isHuman ? a : b.isHuman ? b : null;
  const foe = humanSide === a ? b : a;
  if (humanSide) {
    const home = citiesOf(g, humanSide.id)[0];
    const army = unitsOf(g, foe.id).find((u) => (UNITS[u.kind]?.str ?? 0) > 0);
    if (home && army) {
      const dx = army.q - home.q;
      const dir = dx > 1 ? "east" : dx < -1 ? "west" : army.r > home.r ? "south" : "north";
      note(g, `${civName(foe)} forces are to the ${dir}.`, "war", true);
      for (const u of unitsOf(g, foe.id)) humanSide.vis[at(g, u.q, u.r)?.i ?? -1] = 2;
    }
  }
  return "War.";
}

export function acceptOffer(g: Game, id: string): string {
  const o = g.offers.find((x) => x.id === id);
  if (!o) return "The offer has lapsed.";
  const from = playerBy(g, o.fromId);
  const to = playerBy(g, o.toId);
  if (!from || !to) return "No one is left to sign.";
  const spec: DealSpec = {
    goldGive: o.goldGive,
    goldAsk: o.goldAsk,
    luxGive: o.luxGive,
    luxGet: o.luxGet,
    peace: o.peace,
    borders: o.borders,
  };
  if (spec.goldAsk > to.gold) return "You cannot afford their price.";
  if (spec.luxGet && (luxuryCopies(g, to)[spec.luxGet] ?? 0) < 1) return "You no longer have that resource.";
  applyDeal(g, from, to, spec);
  const demand = (g.demands ?? []).find((d) => d.fromId === o.fromId && d.toId === o.toId && d.state === "open");
  if (demand) {
    demand.state = "paid";
    demand.turn = g.turn;
  }
  g.offers = g.offers.filter((x) => x.id !== id);
  note(g, `You accept ${civName(from)}.`, "gold", true);
  return "Signed.";
}

export function rejectOffer(g: Game, id: string) {
  const o = g.offers.find((x) => x.id === id);
  if (!o) return;
  const from = playerBy(g, o.fromId);
  const to = playerBy(g, o.toId);
  if (from && to) from.opinion[to.id] = (from.opinion[to.id] ?? 0) - 2;
  const demand = (g.demands ?? []).find((d) => d.fromId === o.fromId && d.toId === o.toId && d.state === "open");
  if (demand) {
    demand.state = "refused";
    demand.turn = g.turn;
  }
  g.offers = g.offers.filter((x) => x.id !== id);
}

/**
 * Happiness after the People tick: routes unhappiness into Order and the commons,
 * spawns rebels when very unhappy, and runs the Golden Age counter.
 */
export function tickHappiness(g: Game, p: Player) {
  const h = happiness(g, p).total;
  const commons = p.order.factions.find((f) => f.id === "commons");
  if (h < 0) {
    const pts = Math.min(10, -h);
    p.order.unrest = Math.min(100, p.order.unrest + pts * 0.5);
    if (commons) commons.mood = Math.max(-100, commons.mood - pts * 0.5);
  } else if (h >= RULES.goldenAt) {
    if (commons) commons.mood = Math.min(100, commons.mood + 0.5);
  }
  if (h <= RULES.revoltAt) {
    const cities = citiesOf(g, p.id);
    if (cities.length && Math.random() < 0.25) {
      const c = cities[Math.floor(Math.random() * cities.length)];
      const spot = neighborsOf(g, c.q, c.r).find((t) => t.elev !== "mountain" && !["ocean", "coast", "lake"].includes(t.terrain) && !unitsAt(g, t.q, t.r).length && !cityAt(g, t.q, t.r));
      if (spot && spawnUnit(g, BARB, "warrior", spot.q, spot.r)) {
        note(g, `Rebels appear near ${c.name}. Happiness ${h}.`, "bad", true, g.turn + 1);
      }
    }
  }
  if ((p.goldenLeft ?? 0) > 0) {
    p.goldenLeft = (p.goldenLeft ?? 0) - 1;
    if (p.goldenLeft === 0 && p.isHuman) note(g, "The Golden Age ends.", "info", true, g.turn + 1);
    return;
  }
  if (h >= 0) p.goldenPoints = (p.goldenPoints ?? 0) + h;
  const need = goldenNeed(p);
  if ((p.goldenPoints ?? 0) >= need) {
    p.goldenPoints = (p.goldenPoints ?? 0) - need;
    p.goldenCount = (p.goldenCount ?? 0) + 1;
    p.goldenLeft = RULES.goldenTurns;
    if (p.isHuman) note(g, `A Golden Age begins: ${RULES.goldenTurns} turns. +1 gold on worked tiles that give gold, +${Math.round(RULES.goldenMod * 100)}% production and culture.`, "good", true, g.turn + 1);
  }
}

export function resolvePlayer(g: Game, p: Player) {
  if (p.eliminated) return;
  const cities = citiesOf(g, p.id);
  const led = forecast(g, p);
  const goldBefore = p.gold;
  p.gold += led.net;
  if (p.gold < 0) {
    p.debt = Math.min(480, p.debt + Math.round(-p.gold));
    p.gold = 0;
  }
  if (p.isHuman) {
    g.incomeNet = led.net;
    g.incomeDelta = p.gold - goldBefore;
  }
  const reports = new Map<string, CityReport>();
  for (const c of cities) reports.set(c.id, cityReport(g, p, c));

  for (const c of cities) {
    const rep = reports.get(c.id)!;
    if (c.pop < RULES.popCap && !avoidsGrowth(p, c)) {
      c.foodBox += rep.surplus;
      if (rep.surplus > 0 && c.riot <= 0 && c.foodBox >= rep.need) {
        c.pop += 1;
        const keep = Math.min(0.75, c.buildings.reduce((s, id) => s + (BLDG_BY[id]?.growthKeep ?? 0), 0));
        c.foodBox = Math.round(rep.need * keep);
        if (p.isHuman) note(g, `${c.name} grows to ${c.pop}.`, "good", true);
      } else if (c.foodBox < 0) {
        c.foodBox = 0;
        if (c.pop > 1) {
          c.pop -= 1;
          if (p.isHuman) note(g, `${c.name} starves to ${c.pop}.`, "bad", true);
        }
      }
    }
    tickProd(g, p, c, rep);
    growBorders(g, c, rep.yields.cul);
    if (c.attacked !== g.turn) c.hp = Math.min(RULES.cityHp, c.hp + RULES.cityHeal);
    if (c.occupied > 0) c.occupied -= 1;
  }

  tickResearch(g, p, led.science);
  p.culture += led.culture;
  p.cultureBank += led.culture;
  p.faith += led.faith;
  p.tourism += led.tourism;
  tolls(g, p);

  if (p.gold < 0) {
    p.debt = Math.min(480, p.debt + Math.round(-p.gold));
    p.gold = 0;
  }
  if (p.gold === 0 && led.net < 0) {
    const income = Math.max(0, led.afterInflation);
    const upkeepNow = () => forecast(g, p).unitUpkeep;
    let guard = 0;
    while (upkeepNow() > income && guard < 40) {
      guard += 1;
      const paid = unitsOf(g, p.id).filter((u) => (UNITS[u.kind]?.maint ?? 0) > 0);
      const garrison = paid.filter((u) => g.cities.some((c) => c.ownerId === p.id && c.q === u.q && c.r === u.r));
      const pool = garrison.length ? garrison : paid;
      pool.sort((a, b) => (UNITS[a.kind]?.cost ?? 0) - (UNITS[b.kind]?.cost ?? 0) || a.id.localeCompare(b.id));
      const victim = pool[0];
      if (!victim) break;
      const label = UNITS[victim.kind]?.name ?? "Unit";
      removeUnit(g, victim);
      if (p.isHuman) note(g, `${label} disbanded. Treasury empty.`, "bad", true);
    }
    p.deficitStreak += 1;
    if (p.deficitStreak >= RULES.defaultStreak) {
      p.inflation = Math.min(RULES.inflateCap, p.inflation + 10);
      p.austerity = 8;
      p.debt = Math.round(p.debt * 0.55);
      p.gold = 0;
      p.deficitStreak = 0;
      for (const id of p.met) p.opinion[id] = (p.opinion[id] ?? 0) - 22;
      note(g, `${civName(p)} defaults on its debt.`, "bad", true);
    } else if (p.isHuman) note(g, "The treasury is short.", "bad", true);
  } else p.deficitStreak = 0;

  const mods = gatherMods(g, p);
  let drift = mods.inflDrift;
  if (p.stance === "open") drift += 0.9;
  else if (p.stance === "hard") drift -= 0.55;
  else drift += (6 - p.inflation) * 0.1;
  if (p.tax === "levy") drift += 0.12;
  if (p.debt > 180) drift += 0.1;
  p.inflation = Math.max(0, Math.min(RULES.inflateCap, +(p.inflation + drift).toFixed(2)));
  if (p.reform > 0) p.reform -= 1;
  if (p.austerity > 0) p.austerity -= 1;
  for (const id of p.warWith) p.warTurns[id] = (p.warTurns[id] ?? 0) + 1;

  for (const u of unitsOf(g, p.id)) {
    if ((!u.marched || u.promo.includes("march")) && u.hp < 100) {
      const tile = at(g, u.q, u.r);
      const city = tile ? cityAt(g, tile.q, tile.r) : undefined;
      let heal = RULES.healWild;
      if (city && city.ownerId === p.id) heal = RULES.healCity;
      else if (tile && tile.ownerId === p.id) heal = RULES.healOwn;
      if (u.fortify > 0) heal += RULES.healFort;
      const nearMedic = neighborsOf(g, u.q, u.r).some((nb) =>
        unitsAt(g, nb.q, nb.r).some((o) => o.ownerId === p.id && o.promo.includes("medic")),
      );
      if (nearMedic) heal += 5;
      u.hp = Math.min(100, u.hp + heal);
    }
    if (u.fortify > 0 && !u.marched) u.fortify = Math.min(6, u.fortify + 1);
  }

  for (const t of g.tiles) {
    if (!t.job) continue;
    const u = g.units.find((x) => x.id === t.job!.unitId);
    if (!u || u.ownerId !== p.id) continue;
    if (u.q !== t.q || u.r !== t.r) {
      t.job = null;
      continue;
    }
    t.job.left -= 1;
    if (t.job.left <= 0) finishJob(g, p, t);
  }

  for (const r of g.routes) if (r.ownerId === p.id) r.left -= 1;
  g.routes = g.routes.filter((r) => r.left > 0);
  for (const d of p.luxDeals) d.turns -= 1;
  p.luxDeals = p.luxDeals.filter((d) => d.turns > 0);
  for (const id of Object.keys(p.grantsOB)) if (p.grantsOB[id] <= g.turn) delete p.grantsOB[id];
  for (const c of citiesOf(g, p.id)) assign(g, c);
  const fed = (capitalOf(g, p) && cityReport(g, p, capitalOf(g, p)!).surplus >= 0) || false;
  const ctx = orderCtx(g, p, citiesOf(g, p.id), fed);
  const host = hostOf(g, p);
  ctx.strain = host.cap > 0 ? host.fielded / host.cap : 0;
  const events = p.order ? tickOrder(p, ctx, citiesOf(g, p.id)) : [];
  for (const ev of events) {
    note(g, ev.text, ev.kind === "depose" || ev.kind === "revolt" || ev.kind === "feudal" ? "bad" : "war", true);
    if (ev.breakTrade) g.routes = g.routes.filter((r) => r.ownerId !== p.id || r.baseGold <= 0);
    if (ev.dropBuilding) {
      const cap = capitalOf(g, p);
      const drop = cap?.buildings.find((id) => ["library", "market", "temple", "monument", "shrine"].includes(id));
      if (cap && drop) {
        cap.buildings = cap.buildings.filter((id) => id !== drop);
        note(g, `The ${BLDG_BY[drop]?.name ?? drop} at ${cap.name} is shuttered. The institution failed.`, "bad", true);
      }
    }
    if (ev.kind === "depose") {
      const by = ev.by ?? (p.order.unrest > 60 ? "commons" : "nobles");
      const text = installSuccessor(g, p, by);
      note(g, text, "war", true);
    }
    if (ev.kind === "revolt" && ev.cityId) {
      const city = g.cities.find((c) => c.id === ev.cityId);
      if (city) {
        city.ownerId = BARB;
        city.feudal = false;
        city.capital = false;
        city.queue = [];
        for (const t of g.tiles) if (t.cityId === city.id) t.ownerId = BARB;
        if (p.capitalId === city.id) p.capitalId = citiesOf(g, p.id)[0]?.id ?? null;
      }
    }
  }
  for (const line of tickFaith(p, citiesOf(g, p.id).length, citiesOf(g, p.id).reduce((s, c) => s + c.pop, 0))) note(g, line, "info", true);
  const roads = g.tiles.filter((t) => t.ownerId === p.id && t.road).length;
  for (const line of tickRealm(p, { cities: citiesOf(g, p.id).length, roads })) note(g, line, "war", true);
  for (const line of tickInstitutions(g, p)) note(g, line, "info", true);
  for (const line of tickCraft(g, p)) note(g, line, "info", true);
  for (const line of tickFaithPath(g, p)) note(g, line, "war", true);
  for (const line of tickPeople(g, p)) note(g, line, "info", true);
  tickHappiness(g, p);
  for (const line of tickNation(g, p)) note(g, line, "war", p.isHuman);
  for (const line of tickUnify(g, p)) note(g, line, "good", p.isHuman);
  for (const line of tickRealmSystems(g, p)) note(g, line, "info", p.isHuman);
  for (const line of levantTick(g, p)) note(g, line, "info", p.isHuman);
  for (const line of tickGovernment(g, p)) note(g, line, "war", true);
  p.order.unrest = Math.round(p.order.unrest);
  p.order.legitimacy = Math.round(p.order.legitimacy);
  p.order.consent = Math.round(p.order.consent);
  const shed = shedHost(g, p, (id) => {
    const u = g.units.find((x) => x.id === id);
    if (u) removeUnit(g, u);
  });
  if (shed.length) note(g, `The host cannot be fed or armed. Disbanded: ${shed.join(", ")}.`, "war", p.isHuman);
}

function tickProd(g: Game, p: Player, city: City, rep: CityReport) {
  const item = city.queue[0];
  if (!item) return;
  if (item.kind === "bldg" || item.kind === "project") {
    const b = BLDG_BY[item.id];
    if (b?.wonder && g.wonders[b.id] && g.wonders[b.id] !== city.id) {
      const refund = Math.round(city.prodBox * 0.5);
      p.gold += refund;
      city.prodBox = 0;
      city.queue.shift();
      if (p.isHuman) note(g, `${b.name} was lost. ${refund} gold recovered from the works.`, "bad", true);
      return;
    }
  }
  city.prodBox += rep.prod;
  if (item.kind === "unit" && item.id === "settler" && city.pop < 2) return;
  if (item.kind === "unit") {
    const need = UNITS[item.id]?.need;
    if (need && usedSupply(g, p, need) >= supplyOf(g, p, need)) return;
  }
  const cost = itemCost(g, p, item);
  if (city.prodBox >= cost) {
    city.prodBox -= cost;
    city.queue.shift();
    complete(g, p, city, item);
  }
}

function growBorders(g: Game, city: City, culture: number) {
  const p = playerBy(g, city.ownerId);
  if (!p) return;
  const mods = gatherMods(g, p);
  city.cultureBox += Math.round(culture * (1 + mods.borderPct));
  let guard = 3;
  while (guard-- > 0) {
    const cost = 10 + city.claims * 7;
    if (city.cultureBox < cost) break;
    const tile = pickClaim(g, city);
    if (!tile) break;
    city.cultureBox -= cost;
    tile.ownerId = city.ownerId;
    tile.cityId = city.id;
    city.claims += 1;
    if (p.isHuman && city.claims % 2 === 0) note(g, `${city.name} pushes its border.`, "info", false);
  }
}

function pickClaim(g: Game, city: City): Tile | null {
  const p = playerBy(g, city.ownerId);
  const maxR = Math.min(4, 2 + Math.floor(city.claims / 5));
  const owned = new Set(g.tiles.filter((t) => t.cityId === city.id).map((t) => t.i));
  let best: Tile | null = null;
  let bestS = -1;
  for (const t of g.tiles) {
    if (t.ownerId || t.terrain === "ocean" || t.feature === "ice") continue;
    if (dist(city.q, city.r, t.q, t.r) > maxR) continue;
    if (!neighborsOf(g, t.q, t.r).some((n) => owned.has(n.i))) continue;
    let s = 1;
    if (t.resource && p && (RESOURCES[t.resource]?.kind !== "strategic" || hasTech(p, t.resource === "horses" ? "animalHusbandry" : "bronzeWorking"))) {
      const k = RESOURCES[t.resource]?.kind;
      s += k === "luxury" ? 8 : k === "strategic" ? 6 : 4;
    }
    if (t.riverEdges) s += 2;
    if (t.elev === "hill") s += 1;
    if (t.terrain === "grassland" || t.terrain === "plains") s += 1;
    if (s > bestS) {
      bestS = s;
      best = t;
    }
  }
  return best;
}

function finishJob(g: Game, p: Player, tile: Tile) {
  const kind = tile.job?.kind;
  tile.job = null;
  if (!kind) return;
  if (kind === "road") tile.road = true;
  else if (kind === "chop") {
    tile.feature = "none";
    const city = g.cities.find((c) => c.id === tile.cityId && c.ownerId === p.id) ?? citiesOf(g, p.id)[0];
    if (city) city.prodBox += 24;
    if (p.isHuman) note(g, "Forest chopped: +24 hammers to the nearest city.", "good", false);
  } else if (kind === "repair") tile.pillaged = false;
  else if (IMPROVEMENTS[kind]) {
    tile.improvement = kind;
    tile.pillaged = false;
  }
}

function cityBombard(g: Game, city: City) {
  const hasDef = city.buildings.some((id) => (BLDG_BY[id]?.cityStr ?? 0) > 0)
    || unitsAt(g, city.q, city.r).some((u) => u.ownerId === city.ownerId && isMil(u));
  const maxR = hasDef ? 2 : 1;
  let best: Unit | null = null;
  for (const u of g.units) {
    if (!isMil(u) || !isHostile(g, city.ownerId, u.ownerId)) continue;
    const d = dist(city.q, city.r, u.q, u.r);
    if (d < 1 || d > maxR) continue;
    if (!lineOfSight(g, city.q, city.r, u.q, u.r)) continue;
    if (!best || u.hp < best.hp) best = u;
  }
  if (!best) return;
  const str = cityStrength(g, city) * 0.7;
  const ds = combatBreakdown(g, best, { mode: "melee", defending: true, vsRanged: true, otherOwnerId: city.ownerId }).final;
  const dealt = harm(str, ds, g);
  best.hp -= dealt;
  fx(g, best.q, best.r, `−${dealt}`, "#d7c07a");
  if (best.hp <= 0) {
    const dead = best;
    eliminateUnit(g, dead);
  }
}

function tolls(g: Game, p: Player) {
  for (const route of g.routes) {
    if (route.ownerId !== p.id || route.left <= 0) continue;
    const from = g.cities.find((c) => c.id === route.fromId);
    const to = g.cities.find((c) => c.id === route.toId);
    if (!from || !to) continue;
    for (const fort of fortsOf(g)) {
      if (fort.ownerId === p.id) continue;
      const near = hexDist(fort.q, fort.r, from.q, from.r) <= fort.radius + 2 || hexDist(fort.q, fort.r, to.q, to.r) <= fort.radius + 2;
      if (!near) continue;
      const owner = g.players.find((o) => o.id === fort.ownerId);
      if (!owner) continue;
      if (owner.warWith.includes(p.id)) {
        route.left = 0;
        if (p.isHuman) note(g, "A fort in the way has closed the trade road.", "bad", true);
      }
    }
  }
}

export function refreshPlayer(g: Game, p: Player) {
  if (p.eliminated) return;
  for (const u of unitsOf(g, p.id)) {
    const def = UNITS[u.kind];
    const tile = at(g, u.q, u.r);
    u.embarked = !!tile && !!def && def.domain === "land" && (isWater(tile) || (u.embarked && isNavigableRiver(tile)));
    u.moves = u.embarked ? 1 : (def?.moves ?? 2);
    u.attacksLeft = u.promo.includes("logistics") ? 2 : 1;
    u.marched = false;
    u.acted = false;
    if (u.kind === "worker" && g.tiles.some((t) => t.job?.unitId === u.id)) {
      u.moves = 0;
      u.acted = true;
    }
    if (p.isHuman && u.gotoQ !== undefined && u.gotoR !== undefined && !u.sleep && u.moves > 0) {
      const before = `${u.q},${u.r}`;
      orderUnit(g, u.id, u.gotoQ, u.gotoR);
      const live = g.units.find((x) => x.id === u.id);
      if (live && `${live.q},${live.r}` === before) {
        live.stuck = (live.stuck ?? 0) + 1;
        if ((live.stuck ?? 0) >= 1) {
          live.stuck = 0;
          const alt = neighborsOf(g, live.q, live.r).find((t) => t.elev !== "mountain" && t.terrain !== "ocean");
          if (alt && live.gotoQ !== undefined && live.gotoR !== undefined) orderUnit(g, live.id, live.gotoQ, live.gotoR);
        }
      } else if (live) live.stuck = 0;
    }
    if ((u.sleep || u.fortify > 0) && tile) {
      const threat = g.units.some((o) => isMil(o) && isHostile(g, u.ownerId, o.ownerId) && hexDist(o.q, o.r, u.q, u.r) <= 2)
        || g.cities.some((c) => isHostile(g, u.ownerId, c.ownerId) && hexDist(c.q, c.r, u.q, u.r) <= 2);
      if (threat) {
        u.sleep = false;
        u.fortify = 0;
        if (p.isHuman) note(g, `${def?.name ?? "A unit"} wakes. An enemy is near.`, "war", true);
      }
    }
  }
  for (const c of citiesOf(g, p.id)) cityBombard(g, c);
}

function fmtLines(lines: CombatModLine[]): string {
  if (!lines.length) return "";
  return " [" + lines.map((l) => l.label + " " + (l.pct > 0 ? "+" : "") + l.pct + "%").join(", ") + "]";
}

export function previewStrike(g: Game, att: Unit, q: number, r: number): string | null {
  const enemy = unitsAt(g, q, r).find((u) => isMil(u) && isHostile(g, att.ownerId, u.ownerId));
  const city = cityAt(g, q, r);
  const tTile = at(g, q, r);
  if (enemy && tTile) {
    const ad = UNITS[att.kind];
    const ranged = !!ad && ad.ranged > 0 && ad.range > 0;
    const ab = combatBreakdown(g, att, { mode: ranged ? "ranged" : "melee", defending: false, target: enemy, targetTile: tTile, otherOwnerId: enemy.ownerId });
    const db = combatBreakdown(g, enemy, { mode: "melee", defending: true, target: att, vsRanged: ranged, otherOwnerId: att.ownerId });
    const deal = harmMean(ab.final, db.final);
    const back = ranged && dist(att.q, att.r, enemy.q, enemy.r) > 1 ? 0 : harmMean(db.final, Math.max(1, ab.final));
    return `Attack: your str ${Math.round(ab.final)} vs ${Math.round(db.final)}, about ${deal} damage${back ? `, about ${Math.round(back * (ranged ? 0.5 : 1))} back` : ", no reply"}.${fmtLines(ab.lines)}${db.lines.length ? " Def:" + fmtLines(db.lines) : ""}`;
  }
  if (city && tTile && isHostile(g, att.ownerId, city.ownerId)) {
    const cs = cityStrength(g, city);
    const ad = UNITS[att.kind];
    const ranged = !!ad && ad.ranged > 0 && ad.range > 0;
    const ab = combatBreakdown(g, att, { mode: ranged ? "ranged" : "melee", defending: false, targetTile: tTile, vsCity: true, otherOwnerId: city.ownerId });
    return `Attack: your str ${Math.round(ab.final)} vs ${cs}, about ${harmMean(ab.final, cs)} damage. Walls at ${city.hp}.${fmtLines(ab.lines)}`;
  }
  return null;
}

export function unlocksOf(techId: string): string[] {
  const tech = TECH_BY[techId];
  const bits = [...(tech?.extras ?? []).map((e) => e.replace(/^Reveals /, ""))];
  for (const u of Object.values(UNITS)) if (u.tech === techId && u.build) bits.push(u.name);
  for (const b of Object.values(BLDG_BY)) if (b.tech === techId) bits.push(b.name);
  return bits;
}
