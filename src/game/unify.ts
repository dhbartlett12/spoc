import { citiesOf, note } from "./model";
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
    city.ownerId = winner.id;
    city.capital = false;
    for (const t of g.tiles) if (t.cityId === city.id) t.ownerId = winner.id;
  }
  for (const u of g.units) if (u.ownerId === loser.id) u.ownerId = winner.id;
  loser.eliminated = true;
  loser.capitalId = null;
  note(g, `${winner.stateName} and ${loser.stateName} become one realm by ${how}.`, "good", winner.isHuman || loser.isHuman);
}

export function peacefulUnion(g: Game, a: Player, b: Player): string {
  if (a.eliminated || b.eliminated) return "One of those realms is already gone.";
  if (b.isHuman) return "A people does not join you unless you ask, and they agree.";
  if (a.warWith.includes(b.id)) return "You cannot unite while at war.";
  const d = unifyDistance(a, b);
  if (d >= 40) return `Cultural distance is ${d}. Peaceful union needs under 40.`;
  if (mindOf(a).meters.trust < 50 || a.order.legitimacy < 50) return "Trust and true legitimacy both need to be at least 50.";
  if (a.gold < 20) return "A union gift costs 20 gold.";
  a.gold -= 20;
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
      }
    } else bag.vassalOf = "";
  }
  if (p.isHuman || p.eliminated) return notes;
  if (g.turn < 16 || g.turn > 120) return notes;
  const kin = g.players.find((o) => o.id !== p.id && !o.isHuman && !o.eliminated && unifyDistance(p, o) < 40 && citiesOf(g, o.id).length > 0);
  if (!kin) return notes;
  if (p.gold >= 20 && citiesOf(g, p.id).length >= citiesOf(g, kin.id).length && (mindOf(p).meters.trust >= 40 || g.turn % 8 === 0)) {
    const text = peacefulUnion(g, p, kin);
    if (!text.includes("needs") && !text.includes("costs") && !text.includes("war")) notes.push(text);
  } else if (g.turn % 15 === 0) {
    offerVassal(g, p, kin);
  }
  return notes;
}

export function levantBonus(p: Player): number {
  const sphere = tribeOf(p)?.sphere;
  return sphere === "Levant" ? 1.2 : 1;
}
