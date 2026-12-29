import {
  adoptPolicy,
  buyItem,
  disband,
  civName,
  enqueue,
  queueReason,
  setResearch,
} from "../actions";
import { BLDG_BY, BUILDINGS, IMPROVEMENTS, RULES, POLICIES, RESOURCES, TREES, UNITS, WONDERS } from "../data";
import { hexDist } from "../hex";
import { canExpand } from "../order";
import {
  assign,
  gatherMods,
  tileYield,
  at,
  availableTechs,
  citiesOf,
  cityReport,
  forecast,
  goldCost,
  happiness,
  hasTech,
  isMil,
  itemCost,
  luxuryCopies,
  note,
  policyReady,
  revealed,
  supplyOf,
  treeLockReason,
  unitsOf,
  usedSupply,
} from "../model";
import type { City, Game, Player, QueueItem } from "../types";
import type { ThreatMap } from "./types";
import { aiStateOf, personalityOf, strategyWeights } from "./strategy";
import { peopleLevel } from "./people";
import { SETTLE_RESERVE, bestNearbyGain, cityLuxuryNeeds, luxuryImprovement, settleContext } from "./settle";
import { cityDanger } from "./threat";

type CityRole = "growth" | "production" | "gold" | "science";

function cityRole(g: Game, p: Player, city: City): CityRole {
  const rep = cityReport(g, p, city);
  if (city.capital && aiStateOf(p).strategy === "science") return "science";
  if (rep.yields.prod >= rep.yields.food && rep.yields.prod >= rep.yields.gold) return "production";
  if (rep.yields.gold > rep.yields.food && rep.yields.gold > rep.yields.prod) return "gold";
  if (rep.yields.sci > rep.yields.prod && city.pop >= 6) return "science";
  return "growth";
}

function bestCombatUnit(g: Game, p: Player, city: City, wantRole?: "melee" | "ranged" | "siege" | "mounted"): QueueItem | null {
  const myMil = unitsOf(g, p.id).filter(isMil);
  const rangedCount = myMil.filter((u) => (UNITS[u.kind]?.ranged ?? 0) > 0 && UNITS[u.kind]?.cls !== "siege").length;
  const siegeCount = myMil.filter((u) => UNITS[u.kind]?.cls === "siege").length;
  const meleeCount = myMil.filter((u) => UNITS[u.kind]?.cls === "melee" || UNITS[u.kind]?.cls === "mounted").length;
  const total = Math.max(1, myMil.length);

  // Army composition target (§2.4): melee >= 40%, ranged >= 30%, siege >= 1
  const desiredRole =
    wantRole ??
    (siegeCount < 1 && myMil.length >= 3 && (p.warWith.length > 0 || aiStateOf(p).strategy === "conquer")
      ? "siege"
      : rangedCount / total < 0.32
        ? "ranged"
        : meleeCount / total < 0.45
          ? "melee"
          : "ranged");

  let best: QueueItem | null = null;
  let bestScore = -1e9;
  for (const def of Object.values(UNITS)) {
    if (def.cls === "civilian" || def.id === "scout" || def.id === "brute") continue;
    if (def.domain === "sea") continue;
    const item: QueueItem = { kind: "unit", id: def.id };
    if (queueReason(g, p, city, item)) continue;
    const isRanged = def.ranged > 0 && def.range > 0 && def.cls !== "siege";
    const roleMatch =
      (desiredRole === "siege" && def.cls === "siege") ||
      (desiredRole === "ranged" && isRanged) ||
      (desiredRole === "melee" && (def.cls === "melee" || def.cls === "mounted")) ||
      (desiredRole === "mounted" && def.cls === "mounted");
    const powerVal = Math.max(def.str, def.ranged * 1.15);
    const score = powerVal * 2 + (roleMatch ? 18 : 0) - def.cost * 0.04;
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}

function countOwnedAndQueued(g: Game, p: Player, unitKind: string): number {
  const cities = citiesOf(g, p.id);
  return (
    unitsOf(g, p.id).filter((u) => u.kind === unitKind).length +
    cities.reduce((n, c) => n + c.queue.filter((q) => q.kind === "unit" && q.id === unitKind).length, 0)
  );
}



const HAPPY_PATH_INDUSTRY = new Set(["steam", "industry", "metalCasting", "machinery", "physics", "education", "scientificTheory", "architecture", "economics", "acoustics", "banking", "printingPress", "gunpowder", "chemistry"]);
const HAPPY_PATH_REFRIG = new Set(["electricity", "biology", "refrigeration", "scientificTheory", "replaceableParts"]);

const CONSTRUCTION_PATH = new Set(["mining", "animalHusbandry", "wheel", "masonry", "mathematics", "construction"]);
const HAPPY_BLDGS = ["colosseum", "circus", "zoo", "stadium"];

/** Happiness a buildable happiness building would add in this city (0 if none can be built). */
function happyBuildingFor(g: Game, p: Player, city: City): QueueItem | null {
  for (const id of HAPPY_BLDGS) {
    const item: QueueItem = { kind: "bldg", id };
    if (!queueReason(g, p, city, item)) return item;
  }
  return null;
}

/**
 * Slow growth by working the city's lowest-food tiles, while keeping enough food not to starve.
 * Locks are stored in the save and released when the civ has happiness room again.
 */
function slowCityGrowth(g: Game, p: Player, city: City, on: boolean) {
  const st = aiStateOf(p);
  const mine = (st.growthLocks?.[city.id] ?? []).filter((i) => city.locks.includes(i));
  if (!on) {
    if (mine.length) {
      city.locks = city.locks.filter((i) => !mine.includes(i));
      assign(g, city);
    }
    if (st.growthLocks) delete st.growthLocks[city.id];
    return;
  }
  const manual = city.locks.filter((i) => !mine.includes(i));
  const mods = gatherMods(g, p);
  const candidates = g.tiles
    .filter((t) => t.cityId === city.id && !(t.q === city.q && t.r === city.r) && t.elev !== "mountain" && t.feature !== "ice" && t.terrain !== "ocean" && !manual.includes(t.i))
    .map((t) => ({ i: t.i, y: tileYield(g, p, t, mods) }));
  if (!candidates.length) return;

  const slots = Math.max(0, city.pop - manual.length);
  const byFood = candidates.slice().sort((a, b) => a.y.food - b.y.food || (b.y.prod * 2 + b.y.gold * 1.5 + b.y.sci) - (a.y.prod * 2 + a.y.gold * 1.5 + a.y.sci));
  const chosen = byFood.slice(0, slots);
  const rest = byFood.slice(slots);

  const center = at(g, city.q, city.r);
  let food = (center ? tileYield(g, p, center, mods, true).food : 0) + (city.capital ? mods.capitalFood : 0);
  for (const i of manual) food += tileYield(g, p, g.tiles[i], mods).food;
  for (const c of chosen) food += c.y.food;
  const eat = city.pop * RULES.popEat;
  while (food < eat && rest.length && chosen.length) {
    const low = chosen[0];
    const high = rest[rest.length - 1];
    if (high.y.food <= low.y.food) break;
    rest.pop();
    chosen.shift();
    chosen.push(high);
    chosen.sort((a, b) => a.y.food - b.y.food);
    food += high.y.food - low.y.food;
  }
  const add = chosen.map((c) => c.i);
  city.locks = [...manual, ...add];
  st.growthLocks ??= {};
  st.growthLocks[city.id] = add;
  assign(g, city, mods);
}

/**
 * Happiness and People management, run before production choices:
 * - slow growth (production focus) while happiness is low or the next population point would push it below 0;
 * - when unhappy, or when People is low, switch a city that is not building a happiness building over to one.
 */
export function manageHappiness(g: Game, p: Player, tm: ThreatMap) {
  const cities = citiesOf(g, p.id);
  if (!cities.length) return;
  const happy = happiness(g, p).total;
  const people = peopleLevel(p);
  const lowPeople = people < 40;
  const slow = happy <= 0 || happy < cities.length || (lowPeople && happy < 4);
  for (const city of cities) {
    const saveForExpansion = cities.length < 4 && happy <= 6 && !p.isHuman;
    const want = slow || saveForExpansion ? "prod" : "balance";
    if (city.focus !== want && (city.focus === "balance" || city.focus === "prod")) {
      city.focus = want;
      assign(g, city);
    }
    slowCityGrowth(g, p, city, city.pop >= 3 && (happy <= 2 || (lowPeople && happy < 3) || saveForExpansion));
  }
  const urgent = happy < 0 || (lowPeople && happy < 3);
  if (!urgent) {
    // Build ahead of growth when there is little happiness left.
    if (happy <= 5) {
      for (const city of cities) {
        if (city.queue.length) continue;
        // A new city with no worker improves its luxury first; a city able to expand chooses in planCities.
        if (g.turn - city.founded <= 10 && !city.capital && unitsOf(g, p.id).every((u) => u.kind !== "worker") && cityLuxuryNeeds(g, p, city).length) continue;
        const item = happyBuildingFor(g, p, city);
        if (item) city.queue.push(item);
      }
    }
    return;
  }
  for (const city of cities) {
    const head = city.queue[0];
    if (head && head.kind === "bldg" && HAPPY_BLDGS.includes(head.id)) continue;
    if (head && head.kind === "project") continue;
    const cd = cityDanger(g, tm, city);
    if (cd > 8 || city.hp < 90) continue;
    if (p.warWith.length > 0 && head && head.kind === "unit" && UNITS[head.id]?.cls !== "civilian" && happy > -6) continue;
    const item = happyBuildingFor(g, p, city);
    if (!item) continue;
    if (head) city.queue[0] = item;
    else city.queue.unshift(item);
  }
}

/**
 * Keep at most one existing or queued Settler per civ, including in saves from earlier versions.
 */
export function normalizeSettlers(g: Game, p: Player) {
  const cities = citiesOf(g, p.id);
  if (!cities.length) return;
  const settlers = unitsOf(g, p.id).filter((u) => u.kind === "settler");
  // Earlier versions left many idle Settlers. Keep one and disband the rest.
  for (const extra of settlers.slice(1)) disband(g, extra);
  let count = Math.min(1, settlers.length);
  const happy = happiness(g, p).total;
  for (const city of cities) {
    city.queue = city.queue.filter((q) => {
      if (q.kind !== "unit" || q.id !== "settler") return true;
      if (count >= 1 || happy < 0) return false;
      count += 1;
      return true;
    });
  }
}

/** Projected happiness after founding a city without new luxuries (-3 for the city, -1 for its 1 starting citizen). */
export function settleRoom(g: Game, p: Player): number {
  const ctx = settleContext(g, p);
  return ctx.happy + ctx.pending - RULES.cityUnhappy - RULES.foundingPop * RULES.popUnhappy;
}

function unimprovedLuxury(g: Game, p: Player): boolean {
  const have = luxuryCopies(g, p);
  for (const t of g.tiles) {
    if (t.ownerId !== p.id || !t.resource || t.job) continue;
    const res = RESOURCES[t.resource];
    if (res?.kind === "luxury" && revealed(p, res.id) && !(have[res.id] > 0)) return true;
  }
  return false;
}

/**
 * §2.5 City production scoring.
 */
export function planCities(g: Game, p: Player, tm: ThreatMap) {
  const cities = citiesOf(g, p.id);
  if (!cities.length) return;
  const st = aiStateOf(p);
  const w = strategyWeights(st.strategy);
  manageHappiness(g, p, tm);
  normalizeSettlers(g, p);
  const happy = happiness(g, p).total;
  const people = peopleLevel(p);
  const lowPeople = people < 40;
  let led: ReturnType<typeof forecast> | null = null;
  const atWar = p.warWith.length > 0;
  const happyWeight = happy < 0 ? 40 : happy < 6 ? 14 : lowPeople ? 10 : 3;
  const room = settleRoom(g, p);
  const milCount = unitsOf(g, p.id).filter(isMil).length;
  const milTarget = Math.max(3, Math.ceil(cities.length * w.armyPerCity) + (atWar ? 2 : 0));

  for (const city of cities) {
    const cd = cityDanger(g, tm, city);
    const threatened = cd > 8 || city.hp < 90;
    const head = city.queue[0];

    // Emergency switch if threatened while building settler or wonder
    if (head && threatened && (head.id === "settler" || (head.kind === "bldg" && BLDG_BY[head.id]?.wonder))) {
      const unit = bestCombatUnit(g, p, city);
      if (unit) city.queue[0] = unit;
      continue;
    }
    if (city.queue.length) continue;

    const rep = cityReport(g, p, city);
    const prodPerTurn = Math.max(2, rep.prod);
    const role = cityRole(g, p, city);
    const milNeed =
      (threatened ? 2.4 : 0) +
      (atWar ? 1.2 : 0) +
      (milCount < milTarget ? (milTarget - milCount) * 0.45 : -0.3) * w.mil;

    let bestItem: QueueItem | null = null;
    let bestScore = -1e9;

    const consider = (item: QueueItem, score: number) => {
      if (queueReason(g, p, city, item)) return;
      if (score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    };

    // 1. Continuity Engine (science victory project in capital)
    if (city.capital && hasTech(p, "continuityThesis")) {
      const eng: QueueItem = { kind: "project", id: "continuityEngine" };
      if (!queueReason(g, p, city, eng)) {
        consider(eng, 200);
      }
    }

    // 2. Worker if needed and unimproved tiles exist near city
    const workers = countOwnedAndQueued(g, p, "worker");
    if (workers < Math.ceil(cities.length * 1.0)) {
      let unimproved = 0;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dq = -2; dq <= 2; dq++) {
          if (hexDist(0, 0, dq, dr) > 2) continue;
          const t = at(g, city.q + dq, city.r + dr);
          if (t && t.ownerId === p.id && !t.improvement && t.elev !== "mountain" && !["ocean", "coast", "lake"].includes(t.terrain)) {
            unimproved += 1;
          }
        }
      }
      if (unimproved >= 2) {
        const turns = itemCost(g, p, { kind: "unit", id: "worker" }) / prodPerTurn;
        consider({ kind: "unit", id: "worker" }, 46 + (workers === 0 ? 18 : 0) - turns);
      }
    }

    // 3. Scout early
    if (countOwnedAndQueued(g, p, "scout") < 1 && (g.turn < 40 || p.met.length < 3)) {
      consider({ kind: "unit", id: "scout" }, 34);
    }

    // 4. Settler for expansion: project happiness after founding, including luxuries at the destination.
    const maxCities = st.strategy === "expand" ? 6 : 5;
    if (
      canExpand(p) &&
      !atWar &&
      !threatened &&
      happy >= 0 &&
      !lowPeople &&
      (city.pop >= 3 || (cities.length < 2 && city.pop >= 2)) &&
      cities.length < maxCities &&
      countOwnedAndQueued(g, p, "settler") < 1
    ) {
      // Training the Settler frees one point of happiness.
      let projected = room + 1;
      if (projected < SETTLE_RESERVE) {
        const ctx = settleContext(g, p);
        projected += bestNearbyGain(g, p, city, ctx);
      }
      if (projected >= SETTLE_RESERVE) {
        const turns = itemCost(g, p, { kind: "unit", id: "settler" }) / prodPerTurn;
        consider({ kind: "unit", id: "settler" }, 54 + w.settlerBonus + (cities.length < 2 ? 22 : 0) - turns);
      }
    }

    // A newly founded city trains a worker to improve its luxuries if none is available.
    if (!threatened && g.turn - city.founded <= 10 && countOwnedAndQueued(g, p, "worker") < cities.length) {
      const needs = cityLuxuryNeeds(g, p, city);
      if (needs.length) consider({ kind: "unit", id: "worker" }, 75);
    }

    // 5. Buildings
    for (const b of BUILDINGS) {
      const item: QueueItem = { kind: "bldg", id: b.id };
      if (queueReason(g, p, city, item)) continue;
      // Economy guardrail so AI doesn't run into deficit spiral
      if ((led ?? (led = forecast(g, p))).net < 4 && b.maint > 0 && !b.gold && !b.goldPct && !b.happy && b.id !== "granary" && b.id !== "walls") continue;
      if (b.maint >= 2 && (led ?? (led = forecast(g, p))).net < b.maint + 2 && !b.happy && !b.gold && !b.goldPct) continue;

      const foodGain = (b.food ?? 0) + (b.growthKeep ? 1.5 : 0) + (b.seaFood ? 1.5 : 0);
      const growthPenalty = happy <= 2 || lowPeople ? 8.0 * foodGain : 0;
      const prodGain = (b.prod ?? 0) + (b.prodPct ? rep.yields.prod * b.prodPct : 0);
      const goldGain = (b.gold ?? 0) + (b.goldPct ? rep.yields.gold * b.goldPct : 0) + (b.tradeSlot ? 4 : 0);
      const sciGain = (b.sci ?? 0) + (b.sciPer2 ? city.pop * 0.5 : 0) + (b.sciPct ? rep.yields.sci * b.sciPct : 0);
      const culGain = (b.cul ?? 0) + (b.tour ?? 0) * 0.5;
      const faithGain = b.faith ?? 0;
      const happyGain = (b.happy ?? 0) + (b.removeOccupy && city.occupied ? 4 : 0);
      const defBonus = (b.cityStr ?? 0) * (threatened ? 4.0 : atWar ? 1.5 : 0.4);
      const xpVal = (b.xpBonus ?? 0) * (st.strategy === "conquer" ? 0.5 : 0.15);
      const turns = itemCost(g, p, item) / prodPerTurn;

      const roleMult =
        role === "growth" && foodGain > 0
          ? 1.2
          : role === "production" && prodGain > 0
            ? 1.2
            : role === "gold" && goldGain > 0
              ? 1.2
              : role === "science" && sciGain > 0
                ? 1.25
                : 1.0;

      const score =
        (3.0 * foodGain * w.food +
          3.0 * prodGain * w.prod +
          1.5 * goldGain * w.gold +
          2.5 * sciGain * w.sci +
          1.5 * culGain * w.cul +
          (2.4 * faithGain * w.faith + (faithGain > 0 && personalityOf(p) === "pious" ? 6 : 0))) *
          roleMult +
        happyWeight * happyGain +
        defBonus +
        xpVal -
        growthPenalty +
        (b.id === "granary" && g.turn < 50 && happy > 1 && !lowPeople ? 12 : 0) -
        1.0 * turns -
        0.5 * b.maint;

      consider(item, score);
    }

    // 6. Wonders: never start if happiness < 0 or at war and city threatened
    const alreadyWondering = cities.some((c) => c.queue.some((q) => BLDG_BY[q.id]?.wonder));
    if (city.capital && city.pop >= 4 && happy >= 0 && !threatened && !atWar && !alreadyWondering && (led ?? (led = forecast(g, p))).net >= 4) {
      for (const b of WONDERS) {
        const item: QueueItem = { kind: "bldg", id: b.id };
        if (queueReason(g, p, city, item)) continue;
        const turns = itemCost(g, p, item) / prodPerTurn;
        if (turns > 28) continue;
        const score =
          14 +
          3.0 * (b.food ?? 0) * w.food +
          3.0 * (b.prod ?? 0) * w.prod +
          1.5 * (b.gold ?? 0) * w.gold +
          2.5 * (b.sci ?? 0) * w.sci +
          2.0 * (b.cul ?? 0) * w.cul +
          1.5 * (b.faith ?? 0) * w.faith +
          happyWeight * (b.happy ?? 0) -
          1.0 * turns;
        consider(item, score);
      }
    }

    // Happiness wonders can also be started while unhappy if no regular happiness building is available here.
    if (city.capital && city.pop >= 3 && happy < 0 && !threatened && !atWar && !alreadyWondering && !happyBuildingFor(g, p, city)) {
      for (const b of WONDERS) {
        const gain = (b.happy ?? 0) + (b.id === "concord" ? 2 : 0);
        if (gain <= 0) continue;
        const item: QueueItem = { kind: "bldg", id: b.id };
        const turns = itemCost(g, p, item) / prodPerTurn;
        if (turns <= 16) consider(item, 22 + 6 * gain - turns);
      }
    }

    // 7. Military unit
    const unit = bestCombatUnit(g, p, city);
    if (unit) {
      const def = UNITS[unit.id];
      const turns = itemCost(g, p, unit) / prodPerTurn;
      const unitVal = 18 + Math.max(def.str, def.ranged) * 0.6;
      const score = 10 + milNeed * unitVal - 1.0 * turns - 0.5 * def.maint;
      consider(unit, score);
    }

    // 8. Unhappy with no happiness building available: build gold income, improve luxuries, defend, or train workers.
    if ((happy < 0 || lowPeople) && !happyBuildingFor(g, p, city) && !(bestItem && (bestItem as QueueItem).kind === "project")) {
      if (!threatened) {
        for (const id of ["courthouse", "market", "mint", "bank", "amphitheater", "monument", "printing", "library", "university", "walls", "castle", "workshop", "forge", "temple", "shrine"]) {
          const b = BLDG_BY[id];
          if (!b) continue;
          const item: QueueItem = { kind: "bldg", id };
          if (queueReason(g, p, city, item)) continue;
          if (id === "courthouse" && !(city.occupied > 0 && city.founderId !== p.id)) continue;
          const income = (led ?? (led = forecast(g, p))).net;
          if (b.maint > 0 && income < b.maint && !b.gold && !b.goldPct) continue;
          let score = 30;
          if (id === "courthouse") score = 150;
          else if (b.gold || b.goldPct) score = 48;
          else if (b.cul) score = 40;
          else if (b.cityStr) score = atWar || cd > 3 ? 46 : 30;
          else if (b.sci) score = 32;
          if ((b.food ?? 0) > 0) score -= 20;
          consider(item, score - itemCost(g, p, item) / prodPerTurn);
        }
        if (unimprovedLuxury(g, p) && countOwnedAndQueued(g, p, "worker") < cities.length + 1) {
          consider({ kind: "unit", id: "worker" }, 60);
        }
      }
      if (unit && milCount < milTarget + 1) {
        consider(unit, 34 - itemCost(g, p, unit) / prodPerTurn);
      }
    }

    if (!bestItem && unit) consider(unit, 1);

    if (bestItem) {
      const chosen = bestItem as QueueItem;
      if (chosen.kind === "bldg" && BLDG_BY[chosen.id]?.wonder && !p.isHuman) {
        note(g, `${civName(p)} has begun ${BLDG_BY[chosen.id]?.name ?? chosen.id}.`, "info", true);
      }
      enqueue(g, p, city, chosen);
    }
  }
}

/**
 * §2.5 Research scoring.
 */
export function thinkResearch(g: Game, p: Player, tm: ThreatMap) {
  if (p.research) return;
  const opts = availableTechs(p);
  if (!opts.length) return;
  const st = aiStateOf(p);
  const w = strategyWeights(st.strategy);
  const happy = happiness(g, p).total;
  const cities = citiesOf(g, p.id);

  // Scan radius 3 around own cities for unimproved luxury/strategic resources and farms (O(cities) instead of O(map))
  const neededImpTechs = new Set<string>();
  let farmCount = 0;
  const seen = new Set<number>();
  for (const c of cities) {
    for (let dr = -3; dr <= 3; dr++) {
      for (let dq = -3; dq <= 3; dq++) {
        if (hexDist(0, 0, dq, dr) > 3) continue;
        const t = at(g, c.q + dq, c.r + dr);
        if (!t || t.ownerId !== p.id || seen.has(t.i)) continue;
        seen.add(t.i);
        if (t.improvement === "farm") farmCount += 1;
        if (t.resource && revealed(p, t.resource)) {
          const res = RESOURCES[t.resource];
          if (res && t.improvement !== res.imp) {
            const impTech =
              res.imp === "plantation"
                ? "calendar"
                : res.imp === "camp"
                  ? "trapping"
                  : res.imp === "pasture"
                    ? "animalHusbandry"
                    : res.imp === "quarry"
                      ? "masonry"
                      : res.imp === "mine"
                        ? "mining"
                        : res.imp === "boats"
                          ? "sailing"
                          : "";
            if (impTech) neededImpTechs.add(impTech);
          }
        }
      }
    }
  }

  const newCityLuxuryTechs = new Set<string>();
  for (const c of cities) {
    if (g.turn - c.founded > 10) continue;
    for (const t of cityLuxuryNeeds(g, p, c)) {
      const imp = luxuryImprovement(p, t);
      if (imp && IMPROVEMENTS[imp] && !hasTech(p, IMPROVEMENTS[imp].tech)) newCityLuxuryTechs.add(IMPROVEMENTS[imp].tech);
    }
  }

  const underThreat = cities.some((c) => cityDanger(g, tm, c) > 8) || p.warWith.length > 0;
  let bestId = opts[0].id;
  let bestScore = -1e9;

  for (const tech of opts) {
    let score = 0;
    // Value buildings unlocked
    for (const b of BUILDINGS) {
      if (b.tech !== tech.id) continue;
      score +=
        2.5 * (b.food ?? 0) * w.food +
        2.5 * (b.prod ?? 0) * w.prod +
        1.5 * (b.gold ?? 0) * w.gold +
        3.0 * ((b.sci ?? 0) + (b.sciPer2 ? 3 : 0) + (b.sciPct ? 4 : 0)) * w.sci +
        1.5 * (b.cul ?? 0) * w.cul +
        2.2 * (b.faith ?? 0) * w.faith + ((b.faith ?? 0) > 0 && personalityOf(p) === "pious" ? 6 : 0) +
        (happy < 2 || peopleLevel(p) < 40 ? 16 : 2) * (b.happy ?? 0) +
        (underThreat ? 2 : 0.3) * (b.cityStr ?? 0);
    }
    // Value units unlocked
    for (const u of Object.values(UNITS)) {
      if (u.tech !== tech.id || u.cls === "civilian") continue;
      score += Math.max(u.str, u.ranged) * 0.45 * w.mil * (underThreat ? 1.5 : 1.0);
    }
    // Bonus for unlocking improvements on resources we already own
    if (neededImpTechs.has(tech.id)) score += happy < 2 ? 40 : 16;
    if (newCityLuxuryTechs.has(tech.id)) score += 60;
    if (happy < 5 || peopleLevel(p) < 40) {
      if (!hasTech(p, "construction") && CONSTRUCTION_PATH.has(tech.id)) score += happy < 2 ? 55 : 35;
      if (p.policies.includes("comMercantilism") && tech.id === "currency") score += 25;
    }
    if (happy < 1 || peopleLevel(p) < 40) {
      const hasColosseum = cities.some((c) => c.buildings.includes("colosseum"));
      if (hasColosseum && !hasTech(p, "industry") && HAPPY_PATH_INDUSTRY.has(tech.id)) score += 45;
      if (hasTech(p, "industry") && !hasTech(p, "refrigeration") && HAPPY_PATH_REFRIG.has(tech.id)) score += 35;
    }
    // Bonus for revealing strategic resources
    if (tech.id === "animalHusbandry" || tech.id === "bronzeWorking" || tech.id === "ironWorking" || tech.id === "steam") {
      score += 10 * w.mil;
    }
    // Civil Service / Fertilizer bonus when many farms exist
    if ((tech.id === "civilService" || tech.id === "fertilizer") && farmCount >= 3) {
      score += Math.min(25, farmCount * 3.5) * w.food;
    }
    if (tech.id === "continuityThesis") score += 60 * w.sci;
    score -= 0.05 * tech.cost;

    if (score > bestScore) {
      bestScore = score;
      bestId = tech.id;
    }
  }
  setResearch(g, p, bestId);
}

/**
 * §2.5 Policy selection across all M3 trees.
 */
export function thinkPolicy(g: Game, p: Player) {
  if (!policyReady(p)) return;
  const st = aiStateOf(p);
  const pers = personalityOf(p);
  const happy = happiness(g, p).total;
  const openable = TREES.map((t) => t.id).filter((t) => !treeLockReason(g, p, t));
  const opened = openable.filter((t) => p.policies.includes(t));

  // When unhappy, take happiness policies first: Piety (Mandate, then the rest of the tree for the finisher) and Commerce.
  if (happy < 6 || peopleLevel(p) < 40) {
    const order = ["pietyMandate", "piety", "pietyClergy", "pietyTolerance", "commerce", "comProtectionism", "comMercantilism", "comCaravans", "exploration", "expTreasure"];
    for (const id of order) {
      const pol = POLICIES.find((x) => x.id === id);
      if (!pol || p.policies.includes(id)) continue;
      if (treeLockReason(g, p, pol.tree)) continue;
      if (!pol.opener && !p.policies.includes(pol.tree)) continue;
      adoptPolicy(g, p, id);
      return;
    }
  }

  // Finish an opened tree first
  for (const tree of opened) {
    const next = POLICIES.find((x) => x.tree === tree && !x.opener && !x.finisher && !p.policies.includes(x.id));
    if (next) {
      adoptPolicy(g, p, next.id);
      return;
    }
  }

  // Otherwise pick best unopened tree for strategy + personality + happiness
  const prefs: string[] = [];
  if (st.strategy === "conquer" || st.strategy === "defend" || pers === "aggressive") prefs.push("command", "tradition", "commerce");
  if (st.strategy === "science" || pers === "scholarly") prefs.push("rationalism", "liberty", "tradition");
  if (st.strategy === "expand") prefs.push("liberty", "exploration", "commerce");
  if (st.strategy === "grow" || pers === "mercantile") prefs.push("commerce", "liberty", "tradition", "patronage");
  if (happy < 0) prefs.push("tradition", "commerce", "piety");
  if (st.strategy === "culture" || pers === "pious") prefs.push("piety", "aesthetics", "tradition");
  prefs.push(...openable);

  for (const tree of prefs) {
    if (openable.includes(tree) && !p.policies.includes(tree)) {
      adoptPolicy(g, p, tree);
      return;
    }
  }
}

/** Gold spending: happiness buildings first when unhappy, units when threatened, else high-value buildings. */
export function thinkSpend(g: Game, p: Player, tm: ThreatMap) {
  // When unhappy, buy an available happiness building as soon as it is affordable.
  if (p.debt <= 40 && p.gold >= 80) {
    const h = happiness(g, p).total;
    if (h < 0 || (peopleLevel(p) < 40 && h < 3)) {
      const ordered = citiesOf(g, p.id);
      for (const city of ordered) {
        for (const id of HAPPY_BLDGS) {
          const item: QueueItem = { kind: "bldg", id };
          if (!queueReason(g, p, city, item) && p.gold - goldCost(g, p, item) >= 30) {
            buyItem(g, p, city, item);
            return;
          }
          // The same building may be queued here; buy it to finish it now.
          if (city.queue[0]?.kind === "bldg" && city.queue[0].id === id && p.gold - goldCost(g, p, item) >= 30) {
            const saved = city.queue.slice();
            city.queue = saved.slice(1);
            const res = queueReason(g, p, city, item) ? null : buyItem(g, p, city, item);
            if (res !== "Bought.") city.queue = saved;
            else return;
          }
        }
      }
    }
  }
  if (p.gold < 220 || p.debt > 40) return;
  let led: ReturnType<typeof forecast> | null = forecast(g, p);
  if (led.net < 3) return;
  const happy = happiness(g, p).total;
  for (const city of citiesOf(g, p.id)) {
    if (happy < 0) {
      for (const id of ["colosseum", "circus", "theatre", "zoo", "stadium"]) {
        const item: QueueItem = { kind: "bldg", id };
        if (!queueReason(g, p, city, item) && p.gold - goldCost(g, p, item) >= 120) {
          buyItem(g, p, city, item);
          return;
        }
      }
    }
    const cd = cityDanger(g, tm, city);
    if ((p.warWith.length > 0 || cd > 8) && p.gold > 220) {
      const unit = bestCombatUnit(g, p, city);
      if (unit && !queueReason(g, p, city, unit) && p.gold - goldCost(g, p, unit) >= 140) {
        buyItem(g, p, city, unit);
        return;
      }
    }
    const want = (led ?? (led = forecast(g, p))).net < 8 ? ["market", "mint", "bank", "granary", "library", "university"] : ["granary", "library", "university", "workshop", "market"];
    for (const id of want) {
      const item: QueueItem = { kind: "bldg", id };
      if (queueReason(g, p, city, item)) continue;
      const maint = BLDG_BY[id]?.maint ?? 0;
      if (maint >= 2 && (led ?? (led = forecast(g, p))).net < maint + 3) continue;
      if (p.gold - goldCost(g, p, item) < 180) continue;
      buyItem(g, p, city, item);
      return;
    }
  }
}

export function armyReadiness(g: Game, p: Player, targetCity: City): { ready: boolean; count: number; need: number; hasSiege: boolean } {
  const myMil = unitsOf(g, p.id).filter((u) => isMil(u) && u.kind !== "scout" && UNITS[u.kind]?.cls !== "naval");
  const walled = targetCity.buildings.includes("walls") || targetCity.buildings.includes("castle");
  const hasSiege = myMil.some((u) => UNITS[u.kind]?.cls === "siege");
  const need = walled ? 4 : 3;
  const ready = myMil.length >= need && (!walled || hasSiege || myMil.length >= 5);
  return { ready, count: myMil.length, need, hasSiege };
}
