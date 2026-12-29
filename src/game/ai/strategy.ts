import { CIV_BY, RULES } from "../data";
import { hexDist } from "../hex";
import { tribeOf } from "../peoples";
import {
  at,
  canFoundTerrain,
  citiesOf,
  cityDistanceOk,
  foundSiteScore,
  happiness,
  playerBy,
  playerEra,
  power,
} from "../model";
import type { Game, Player } from "../types";
import type { AiState, GrandStrategy, ThreatMap } from "./types";
import { cityDanger } from "./threat";

const ERA_INDEX: Record<string, number> = {
  ancient: 0,
  classical: 1,
  medieval: 2,
  renaissance: 3,
  industrial: 4,
  modern: 5,
};

export function personalityOf(p: Player) {
  return tribeOf(p)?.personality ?? CIV_BY[p.civId]?.personality ?? "mercantile";
}

export function aiStateOf(p: Player): AiState {
  if (!p.ai) {
    p.ai = {
      strategy: "expand",
      strategyTurn: -99,
      lastCityCount: 0,
      lastWarCount: 0,
      wars: {},
      ops: [],
      nextOpId: 1,
    };
  }
  return p.ai;
}

/**
 * §2.1 Grand strategy: recompute every 5 turns or on war/peace/city count change.
 */
export function updateStrategy(g: Game, p: Player, tm: ThreatMap): GrandStrategy {
  const st = aiStateOf(p);
  const cities = citiesOf(g, p.id);
  const cityCount = cities.length;
  const warCount = p.warWith.length;
  const needRecompute =
    g.turn - st.strategyTurn >= 5 ||
    cityCount !== st.lastCityCount ||
    warCount !== st.lastWarCount;

  if (!needRecompute) return st.strategy;

  st.strategyTurn = g.turn;
  st.lastCityCount = cityCount;
  st.lastWarCount = warCount;

  const pers = personalityOf(p);
  const happy = happiness(g, p).total;
  const happyClamped = Math.max(-10, Math.min(15, happy));
  const desiredCities = pers === "aggressive" ? 5 : pers === "mercantile" ? 4 : 4;
  const avgPop = cityCount > 0 ? cities.reduce((s, c) => s + c.pop, 0) / cityCount : 1;
  const eraIdx = ERA_INDEX[playerEra(g, p)] ?? 0;
  const hasUni = cities.some((c) => c.buildings.includes("university"));
  const pastInd = eraIdx >= 4 ? 1 : 0;

  // Count good known sites near own cities (fast radius-8 scan around capital)
  let goodSites = 0;
  const cap = cities[0];
  if (cap && cityCount < desiredCities + 1) {
    for (let dr = -8; dr <= 8; dr += 2) {
      for (let dq = -8; dq <= 8; dq += 2) {
        const d = hexDist(0, 0, dq, dr);
        if (d < RULES.settlerGap || d > 8) continue;
        const t = at(g, cap.q + dq, cap.r + dr);
        if (!t || (p.vis[t.i] ?? 0) === 0 || !canFoundTerrain(t)) continue;
        if (!cityDistanceOk(g, t.q, t.r)) continue;
        if (foundSiteScore(g, t.q, t.r, p) >= 12) goodSites += 1;
        if (goodSites >= 4) break;
      }
      if (goodSites >= 4) break;
    }
  }

  // Threat & power ratio vs neighbors
  let underAttack = 0;
  let enemyNearBorder = 0;
  for (const c of cities) {
    const cd = cityDanger(g, tm, c);
    if (cd > 15 || c.hp < 90) underAttack = 1;
    else if (cd > 4) enemyNearBorder = 1;
  }

  const ourPow = Math.max(1, power(g, p));
  let bestTargetRatio = 0.8;
  let worstEnemyRatio = 1.5;
  let nearbyWeakRival = 0;
  let losingWar = 0;
  for (const id of p.met) {
    const other = playerBy(g, id);
    if (!other || other.eliminated) continue;
    const theirPow = Math.max(1, power(g, other));
    const ratio = ourPow / theirPow;
    if (p.warWith.includes(id)) {
      worstEnemyRatio = Math.min(worstEnemyRatio, ratio);
      if (ratio < 0.85) losingWar = 1;
    }
    const oc = citiesOf(g, other.id);
    let minD = 99;
    for (const c of cities) for (const o of oc) minD = Math.min(minD, hexDist(c.q, c.r, o.q, o.r));
    if (minD <= 14) {
      bestTargetRatio = Math.max(bestTargetRatio, Math.min(2.5, ratio));
      if (ratio >= 1.25) nearbyWeakRival = 1;
    }
  }

  const atWar = warCount > 0 ? 1 : 0;
  const scores: Record<GrandStrategy, number> = {
    expand:
      30 +
      12 * Math.max(0, desiredCities - cityCount) +
      6 * goodSites -
      15 * atWar -
      (happy < 0 ? 25 : 0),
    grow: 25 + 4 * avgPop + 3 * happyClamped + (happy < 0 ? 18 : 0),
    science:
      10 +
      8 * eraIdx +
      (pers === "scholarly" ? 10 : 0) +
      (hasUni ? 15 : 0) +
      20 * pastInd,
    conquer:
      10 +
      (pers === "aggressive" ? 20 : 0) +
      15 * bestTargetRatio +
      10 * nearbyWeakRival -
      (happy <= -10 ? 20 : 0) -
      10 * losingWar,
    defend:
      40 * underAttack +
      20 * enemyNearBorder +
      (worstEnemyRatio < 0.8 ? 10 : 0),
    culture:
      12 +
      4 * eraIdx +
      (pers === "pious" ? 10 : 0) +
      (happy >= 5 ? 8 : 0) -
      10 * atWar,
  };

  // Personality multipliers (§2.1)
  if (pers === "aggressive") scores.conquer *= 1.4;
  if (pers === "scholarly") scores.science *= 1.4;
  if (pers === "mercantile") scores.grow *= 1.3;
  if (pers === "pious") {
    scores.grow *= 1.2;
    scores.culture *= 1.2;
  }

  // SPOC Telos small additive bias (§2.1)
  if (p.telos === "empire") scores.conquer += 8;
  else if (p.telos === "excellence") scores.science += 8;
  else if (p.telos === "harmony") scores.culture += 8;
  else if (p.telos === "survival") scores.defend += 8;
  else if (p.telos === "glory-god") scores.culture += 6;
  else if (p.telos === "equality") scores.grow += 6;

  // Pick highest score
  let best: GrandStrategy = "grow";
  let bestScore = -1e9;
  for (const k of Object.keys(scores) as GrandStrategy[]) {
    if (scores[k] > bestScore) {
      bestScore = scores[k];
      best = k;
    }
  }
  st.strategy = best;
  return best;
}

export interface StrategyWeights {
  food: number;
  prod: number;
  gold: number;
  sci: number;
  cul: number;
  faith: number;
  mil: number;
  settlerBonus: number;
  armyPerCity: number;
}

export function strategyWeights(s: GrandStrategy): StrategyWeights {
  switch (s) {
    case "expand":
      return { food: 1.2, prod: 1.1, gold: 1.0, sci: 0.9, cul: 0.9, faith: 0.9, mil: 0.9, settlerBonus: 24, armyPerCity: 1.5 };
    case "grow":
      return { food: 1.4, prod: 1.1, gold: 1.3, sci: 1.1, cul: 1.0, faith: 1.0, mil: 0.8, settlerBonus: 0, armyPerCity: 1.3 };
    case "science":
      return { food: 1.1, prod: 1.1, gold: 1.0, sci: 1.6, cul: 1.0, faith: 0.9, mil: 0.85, settlerBonus: 0, armyPerCity: 1.4 };
    case "conquer":
      return { food: 0.9, prod: 1.3, gold: 1.1, sci: 1.0, cul: 0.8, faith: 0.8, mil: 1.6, settlerBonus: -10, armyPerCity: 2.6 };
    case "defend":
      return { food: 0.9, prod: 1.2, gold: 1.0, sci: 0.9, cul: 0.8, faith: 0.8, mil: 1.8, settlerBonus: -30, armyPerCity: 2.4 };
    case "culture":
      return { food: 1.1, prod: 1.0, gold: 1.1, sci: 1.0, cul: 1.5, faith: 1.4, mil: 0.8, settlerBonus: 0, armyPerCity: 1.3 };
  }
}
