import {
  civName,
  makePeace,
  proposeDeal,
  type DealSpec,
} from "../actions";
import { RESOURCES } from "../data";
import { hexDist } from "../hex";
import {
  citiesOf,
  happiness,
  luxuryCopies,
  note,
  playerBy,
  power,
} from "../model";
import type { Game, Player } from "../types";
import type { ThreatMap } from "./types";
import { aiStateOf, personalityOf } from "./strategy";
import { armyReadiness } from "./cities";
import { pickStagingTile, pickWarTargetCity } from "./operations";
import { peopleLevel } from "./people";

function minCityDist(g: Game, a: Player, b: Player): number {
  let best = 99;
  for (const c of citiesOf(g, a.id)) for (const d of citiesOf(g, b.id)) best = Math.min(best, hexDist(c.q, c.r, d.q, d.r));
  return best;
}

function pushOffer(g: Game, from: Player, to: Player, spec: DealSpec, text: string) {
  if (g.offers.some((o) => o.fromId === from.id && o.toId === to.id)) return;
  g.offers.push({
    id: `off${g.nextId++}`,
    fromId: from.id,
    toId: to.id,
    ...spec,
    text,
    expires: g.turn + 5,
  });
  if (to.isHuman) note(g, text, "gold", true);
}

function sendDemand(g: Game, from: Player, to: Player) {
  g.demands ??= [];
  const prior = g.demands.find((d) => d.fromId === from.id && d.toId === to.id);
  if (prior?.state === "open") return;
  if (prior && (prior.state === "refused" || prior.state === "paid") && g.turn < (prior.turn ?? 0) + 12) return;
  if (prior) {
    prior.state = "open";
    prior.turn = g.turn;
  } else g.demands.push({ fromId: from.id, toId: to.id, gold: 30, state: "open", turn: g.turn });
  pushOffer(g, from, to, { goldGive: 0, goldAsk: 30, luxGive: null, luxGet: null, peace: false, borders: false }, `${civName(from)} demand 30 gold.`);
}

function tryLuxuryTrade(g: Game, p: Player, other: Player, happy: number) {
  const mineLux = luxuryCopies(g, p);
  const theirsLux = luxuryCopies(g, other);
  const mineSpare = Object.entries(mineLux).find(([, n]) => n >= 2)?.[0] ?? null;
  const theirsNeeded = Object.entries(theirsLux).find(([id, n]) => n >= 2 && (mineLux[id] ?? 0) === 0)?.[0] ?? null;

  // Swap spare luxury for a luxury we lack
  if (mineSpare && theirsNeeded && (theirsLux[mineSpare] ?? 0) === 0) {
    const spec: DealSpec = {
      goldGive: 0,
      goldAsk: 0,
      luxGive: mineSpare,
      luxGet: theirsNeeded,
      peace: false,
      borders: personalityOf(p) === "mercantile",
    };
    if (other.isHuman) {
      pushOffer(g, p, other, spec, `${civName(p)} offers ${RESOURCES[mineSpare]?.name} for ${RESOURCES[theirsNeeded]?.name}.`);
    } else {
      proposeDeal(g, p, other, spec);
    }
    return;
  }

  // Swap any spare luxury with an AI civ that would also gain from the exchange.
  if (!other.isHuman && (happy < 2 || peopleLevel(p) < 40) && theirsNeeded) {
    const spare = Object.entries(mineLux).find(([id, n]) => n >= 2 && (theirsLux[id] ?? 0) <= 0)?.[0];
    if (spare) {
      const result = proposeDeal(g, p, other, { goldGive: 0, goldAsk: 0, luxGive: spare, luxGet: theirsNeeded, peace: false, borders: false });
      if (result === "They accept.") return;
    }
  }

  // Buy a luxury we lack when unhappy and can afford it (§2.6 value by happiness need)
  if ((happy < 2 || peopleLevel(p) < 40) && theirsNeeded && p.gold >= (other.isHuman ? 120 : 90)) {
    const price = happy < -4 ? 85 : 65;
    const spec: DealSpec = { goldGive: price, goldAsk: 0, luxGive: null, luxGet: theirsNeeded, peace: false, borders: false };
    if (other.isHuman) {
      pushOffer(g, p, other, spec, `${civName(p)} offers ${price} gold for ${RESOURCES[theirsNeeded]?.name}.`);
    } else {
      proposeDeal(g, p, other, spec);
    }
    return;
  }

  // Sell spare luxury for gold (keep spares while unhappy)
  if (happy >= 2 && mineSpare && (theirsLux[mineSpare] ?? 0) <= 0 && other.gold > 80) {
    const spec: DealSpec = { goldGive: 0, goldAsk: 70, luxGive: mineSpare, luxGet: null, peace: false, borders: false };
    if (other.isHuman) {
      pushOffer(g, p, other, spec, `${civName(p)} will sell ${RESOURCES[mineSpare]?.name} for 70 gold.`);
    } else {
      proposeDeal(g, p, other, spec);
    }
  }
}

/** Extra luxury-trade pass between AI civs while unhappy. */
export function runLuxuryTrades(g: Game, p: Player) {
  const happy = happiness(g, p).total;
  for (const id of p.met) {
    const other = playerBy(g, id);
    if (!other || other.isHuman || other.eliminated || p.warWith.includes(other.id)) continue;
    tryLuxuryTrade(g, p, other, happy);
  }
}

/**
 * §2.6 Diplomacy: warDesire, army readiness, handoff to MUSTER, peace evaluation, and luxury deals.
 */
export function runDiplomacy(g: Game, p: Player, tm: ThreatMap) {
  const st = aiStateOf(p);
  const pers = personalityOf(p);
  const happy = happiness(g, p).total;
  const ourPow = Math.max(1, power(g, p));
  const alreadyMuster = Object.keys(st.wars).some((id) => st.wars[id].phase === "muster");

  for (const id of p.met) {
    const other = playerBy(g, id);
    if (!other || other.eliminated) continue;
    const theirPow = Math.max(1, power(g, other));
    const ratio = ourPow / theirPow;
    const op = p.opinion[other.id] ?? 0;

    // 1. Peace evaluation if currently at war
    if (p.warWith.includes(other.id)) {
      const wTurns = g.turn - (p.warTurns[other.id] ?? g.turn);
      const losing = ratio < 0.8 && wTurns > 6;
      const broke = p.gold <= 0 && p.debt > 80 && wTurns > 5;
      const tooUnhappy = happy <= -10 && wTurns > 6;
      const plan = st.wars[other.id];
      const goalCaptured = !!plan && !g.cities.some((c) => c.id === plan.targetCityId && c.ownerId === other.id) && st.strategy !== "conquer" && wTurns > 6;
      if (losing || broke || tooUnhappy || goalCaptured) {
        if (other.isHuman) {
          pushOffer(g, p, other, { goldGive: 0, goldAsk: 0, luxGive: null, luxGet: null, peace: true, borders: false }, `${civName(p)} proposes peace.`);
        } else {
          makePeace(g, p, other);
          delete st.wars[other.id];
        }
      }
      continue;
    }

    // 2. Luxury trade when not hostile
    if (op >= -15 || happy < 0) {
      tryLuxuryTrade(g, p, other, happy);
    }

    // 3. War desire & readiness check (§2.6)
    if (g.turn < 18 || p.warWith.length > 0 || alreadyMuster) continue;
    if ((p.truceUntil[other.id] ?? 0) > g.turn) continue;
    if (p.gold < 40 || happy <= -10 || happy < 0 || peopleLevel(p) < 40) continue;

    const borderDist = minCityDist(g, p, other);
    if (borderDist > 18) continue;

    const myLux = luxuryCopies(g, p);
    const theirLux = luxuryCopies(g, other);
    const hasMissingLux = Object.entries(theirLux).some(([lux, n]) => n > 0 && (myLux[lux] ?? 0) === 0);

    const target = pickWarTargetCity(g, p, other.id);
    if (!target) continue;
    const readiness = armyReadiness(g, p, target);

    const warDesire =
      (pers === "aggressive" ? 20 : 0) +
      25 * (Math.min(2.5, ratio) - 1) +
      (borderDist <= 8 ? 10 : 0) +
      0.5 * -op +
      (hasMissingLux ? 15 : 0) +
      (st.strategy === "conquer" ? 10 : 0) -
      (happy <= -10 ? 25 : 0) -
      (p.warWith.length > 0 ? 15 : 0) -
      (readiness.ready ? 0 : 10);

    // Optional gold demand when moderately hostile to human
    if (other.isHuman && warDesire >= 22 && warDesire < 34 && op < -10) {
      sendDemand(g, p, other);
      continue;
    }

    if (warDesire >= 18 && readiness.ready) {
      const stage = pickStagingTile(g, p, tm, target);
      if (stage) {
        st.wars[other.id] = {
          targetCityId: target.id,
          stagingQ: stage.q,
          stagingR: stage.r,
          started: g.turn,
          phase: "muster",
        };
        if (other.isHuman) {
          note(g, `${civName(p)} is preparing for war.`, "war", true);
        }
        return; // one war muster at a time
      }
    }
  }
}
