import type { Game, Player } from "./types";

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

/**
 * The People are a meter, not a purse. Gold stays the currency.
 * Mood, trust, vice, and loyalty feed this number, and it feeds tax, levies, and revolt.
 */
export function readPeople(p: Player): number {
  const commons = p.order.factions.find((f) => f.id === "commons");
  const mood = ((commons?.mood ?? 0) + 100) / 2;
  const viceDrag = p.order.vice === "indulge" ? 8 : p.order.vice === "suppress" ? -2 : 0;
  const church = p.order.institutions.find((i) => i.id === "church");
  const loyalty = church?.loyalty ?? 50;
  const raw = mood * 0.34 + p.order.trust * 0.28 + p.order.cohesion * 0.18 + loyalty * 0.12 + (100 - p.order.crime) * 0.08 - viceDrag;
  return clamp(Math.round(raw));
}

export function tickPeople(g: Game, p: Player): string[] {
  const notes: string[] = [];
  const next = readPeople(p);
  const prev = p.people ?? next;
  p.people = next;
  p.peopleMood = clamp(Math.round(((p.order.factions.find((f) => f.id === "commons")?.mood ?? 0) + 100) / 2));
  if (p.people < 28) {
    p.order.legitimacy = clamp(p.order.legitimacy - 1);
    p.order.unrest = clamp(p.order.unrest + 1.2);
  } else if (p.people > 72) {
    p.order.consent = clamp(p.order.consent + 0.4);
  }
  if (p.people < 22 && prev >= 22 && p.isHuman) {
    notes.push("The People are thin. Where there is no vision, the levy scatters. Tax, muster, and the seal all feel it.");
  }
  const pop = g.cities.filter((c) => c.ownerId === p.id).reduce((s, c) => s + c.pop, 0);
  if (pop > 0 && p.people < 18 && p.order.unrest > 55) {
    p.revBelief = revolutionaryBelief(p);
  }
  return notes;
}

/** What a revolutionary crowd believes. Equality and liberation lean communist; glory and survival lean nationalist. */
export function revolutionaryBelief(p: Player): "nationalist" | "communist" {
  let communist = 0;
  let nationalist = 0;
  if (p.telos === "equality" || p.telos === "liberation") communist += 3;
  if (p.telos === "empire" || p.telos === "survival" || p.telos === "glory-god") nationalist += 3;
  if (p.policies.includes("liberty")) communist += 1;
  if (p.policies.includes("command")) nationalist += 2;
  if (p.order.vice === "indulge") communist += 1;
  const commons = p.order.factions.find((f) => f.id === "commons")?.mood ?? 0;
  if (commons < -20) communist += 2;
  if (p.warWith.length) nationalist += 1;
  if ((p.people ?? 50) < 30) communist += 1;
  return communist >= nationalist ? "communist" : "nationalist";
}

/** Tax yield multiplier from the People. A sullen people pay badly. */
export function peopleTaxFactor(p: Player): number {
  const n = p.people ?? 50;
  if (n >= 70) return 1.08;
  if (n >= 45) return 1;
  if (n >= 28) return 0.9;
  return 0.78;
}

/** Levy multiplier. A trusting people answer the muster. */
export function peopleLevyFactor(p: Player): number {
  const n = p.people ?? 50;
  if (n >= 65) return 1.06;
  if (n < 25) return 0.82;
  return 1;
}
