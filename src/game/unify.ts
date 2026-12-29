import { capitalOf, citiesOf, note } from "./model";
import { hexDist } from "./hex";
import { mindOf } from "./nation";
import { distanceOf, tribeOf } from "./peoples";
import type { Game, Player } from "./types";

export function unifyDistance(a: Player, b: Player): number {
  let d = distanceOf(a.tribeId, b.tribeId);
  if (a.stateFaith && a.stateFaith === b.stateFaith) d = Math.max(0, d - 15);
  const ta = tribeOf(a);
  const tb = tribeOf(b);
  if (ta && tb && ta.sphere === tb.sphere) d = Math.min(d, 28);
  if ((a.tribeId === "hebrews" && b.tribeId === "samaritans") || (a.tribeId === "samaritans" && b.tribeId === "hebrews")) d = Math.min(d, 10);
  return d;
}

function absorb(g: Game, winner: Player, loser: Player, how: string) {
  for (const city of citiesOf(g, loser.id)) {
    delete city.avoidGrowth;
    const legacy = loser.ai?.growthLocks?.[city.id];
    if (legacy) {
      city.locks = city.locks.filter((i) => !legacy.includes(i));
      delete loser.ai!.growthLocks![city.id];
    }
    city.ownerId = winner.id;
    city.capital = false;
    for (const t of g.tiles) if (t.cityId === city.id) t.ownerId = winner.id;
  }
  for (const u of g.units) if (u.ownerId === loser.id) u.ownerId = winner.id;
  loser.eliminated = true;
  loser.capitalId = null;
  note(g, `${winner.stateName.startsWith("The ") ? winner.stateName : `The ${winner.stateName}`} and ${loser.stateName.startsWith("The ") ? loser.stateName.toLowerCase() : `the ${loser.stateName}`} become one realm by ${how}.`, "good", winner.isHuman || loser.isHuman);
}

export function peacefulUnion(g: Game, a: Player, b: Player): string {
  if (a.eliminated || b.eliminated) return "One of those realms is already gone.";
  if (b.isHuman) return "A people joins you only if you ask and they agree.";
  if (a.warWith.includes(b.id)) return "You cannot unite while at war.";
  const d = unifyDistance(a, b);
  const need = a.isHuman ? 40 : 48;
  if (d >= need) return `Cultural distance is ${d}. Peaceful union needs under ${need}.`;
  if (a.isHuman && (mindOf(a).meters.trust < 50 || a.order.legitimacy < 50)) return "Trust and true legitimacy both need to be at least 50.";
  if (!a.isHuman && mindOf(a).meters.trust < 32) return "Trust needs to be at least 32.";
  const gift = a.isHuman ? 20 : 16;
  if (a.gold < gift) return `A union gift costs ${gift} gold.`;
  a.gold -= gift;
  absorb(g, a, b, "peaceful union");
  return `${b.stateName} joins. Distance was ${d}.`;
}

export function offerVassal(g: Game, a: Player, b: Player): string {
  if (a.warWith.includes(b.id)) return "Not while at war.";
  const bag = b as Player & { vassalOf?: string };
  bag.vassalOf = a.id;
  b.gold = Math.max(0, b.gold - 0);
  note(g, `${b.stateName} pays tribute to ${a.stateName} and keeps its own ruler.`, "info", a.isHuman);
  return `${b.stateName} is a vassal. Tribute arrives each turn. They can break free if you are weak.`;
}

export function offerMarriage(g: Game, a: Player, b: Player): string {
  const royal = ["monarchy", "aristocracy", "imperial", "feudal", "absolute", "constitutional"];
  if (!royal.includes(a.structure || "") || !royal.includes(b.structure || "")) return "Marriage alliances need a monarchy on both sides.";
  if (a.gold < 25) return "A marriage gift costs 25 gold.";
  a.gold -= 25;
  a.opinion[b.id] = (a.opinion[b.id] ?? 0) + 12;
  b.opinion[a.id] = (b.opinion[a.id] ?? 0) + 12;
  (a as Player & { betrothed?: string }).betrothed = b.id;
  return `A marriage is agreed with ${b.stateName}. If their line fails, the lands can pass to you.`;
}

export function tickUnify(g: Game, p: Player): string[] {
  const notes: string[] = [];
  const bag = p as Player & { vassalOf?: string };
  if (bag.vassalOf) {
    const lord = g.players.find((o) => o.id === bag.vassalOf);
    if (lord && !lord.eliminated) {
      const tribute = Math.max(1, Math.round(citiesOf(g, p.id).length * 2));
      if (p.gold >= tribute) {
        p.gold -= tribute;
        lord.gold += tribute;
      }
      if (lord.order.legitimacy < 30 || citiesOf(g, lord.id).length === 0) {
        bag.vassalOf = "";
        notes.push(`${p.stateName} breaks free of a weak overlord.`);
      } else if (!p.isHuman && !lord.isHuman && g.turn > 40 && g.turn % 18 === 0 && citiesOf(g, lord.id).length >= citiesOf(g, p.id).length) {
        absorb(g, lord, p, "vassalage");
        notes.push(`${p.stateName} is gathered into ${lord.stateName}.`);
        return notes;
      }
    } else bag.vassalOf = "";
  }
  if (p.isHuman || p.eliminated) return notes;
  if (g.turn < 12 || g.turn > 260) return notes;
  const kin = g.players.find((o) => o.id !== p.id && !o.isHuman && !o.eliminated && unifyDistance(p, o) < 48 && citiesOf(g, o.id).length > 0);
  const stronger = kin ? citiesOf(g, p.id).length >= citiesOf(g, kin.id).length : false;
  if (kin && p.gold >= 16 && stronger && (mindOf(p).meters.trust >= 32 || g.turn % 6 === 0)) {
    const text = peacefulUnion(g, p, kin);
    if (!text.includes("needs") && !text.includes("costs") && !text.includes("war") && !text.includes("Distance")) notes.push(text);
  } else if (kin && g.turn % 10 === 0 && stronger) {
    offerVassal(g, p, kin);
  }
  const living = g.players.filter((o) => !o.eliminated && o.id !== "barb" && citiesOf(g, o.id).length > 0);
  if (living.length > 12 && g.turn >= 80 && citiesOf(g, p.id).length > 0) {
    const mine = citiesOf(g, p.id).length;
    const here = capitalOf(g, p);
    const prey = living
      .filter((o) => o.id !== p.id && !o.isHuman && !o.eliminated && citiesOf(g, o.id).length > 0 && citiesOf(g, o.id).length <= mine)
      .map((o) => ({ o, cap: capitalOf(g, o) }))
      .filter((row) => here && row.cap && hexDist(here.q, here.r, row.cap.q, row.cap.r) <= 28)
      .sort((a, b) => citiesOf(g, a.o.id).length - citiesOf(g, b.o.id).length)[0];
    if (prey && mine >= 1) {
      absorb(g, p, prey.o, "a settlement of neighbors");
      notes.push(`${prey.o.stateName} is gathered into ${p.stateName}.`);
    }
  }
  return notes;
}

export function levantBonus(p: Player): number {
  const sphere = tribeOf(p)?.sphere;
  return sphere === "Levant" ? 1.2 : 1;
}
