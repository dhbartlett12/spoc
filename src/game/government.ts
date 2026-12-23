import { eraBand } from "./eras";
import { revolutionaryBelief } from "./people";
import type { Game, Player, StructureId, TelosId } from "./types";

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

export interface AxisDef {
  id: string;
  name: string;
  degenerate: string;
  bonus: string;
  cost: string;
  unlock: string;
  gold: number;
  sciencePct: number;
  prodPct: number;
  growthPct: number;
  faith: number;
  cohesion: number;
  unrest: number;
}

export const TELOI: AxisDef[] = [
  { id: "survival", name: "Survival", degenerate: "Bare endurance", bonus: "Growth and a cheaper levy while the realm is small.", cost: "Science and culture stay thin.", unlock: "Every tribe starts here.", gold: 0, sciencePct: -0.04, prodPct: 0, growthPct: 0.08, faith: 0, cohesion: 2, unrest: 0 },
  { id: "glory-god", name: "God's Glory", degenerate: "Zealotry", bonus: "Faith and cohesion from a loyal priesthood.", cost: "Merchants and inquiry pay a toll.", unlock: "A temple, or turn 20.", gold: 40, sciencePct: -0.06, prodPct: 0, growthPct: 0, faith: 2, cohesion: 4, unrest: -1 },
  { id: "liberation", name: "Liberation", degenerate: "License", bonus: "Culture and a people who feel the law is theirs.", cost: "The levy answers slowly.", unlock: "Turn 40.", gold: 50, sciencePct: 0.04, prodPct: -0.04, growthPct: 0, faith: 0, cohesion: -2, unrest: 1 },
  { id: "equality", name: "Equality", degenerate: "Levelling", bonus: "Commons mood and a broader levy.", cost: "Nobles sour, and elite troops cost more trust.", unlock: "Turn 50.", gold: 55, sciencePct: 0.02, prodPct: 0, growthPct: 0.03, faith: 0, cohesion: 1, unrest: 0 },
  { id: "excellence", name: "Excellence", degenerate: "Pedantry", bonus: "Science and the universities.", cost: "Growth slows while the schools take the young.", unlock: "Writing.", gold: 60, sciencePct: 0.1, prodPct: 0, growthPct: -0.04, faith: 0, cohesion: 0, unrest: 0 },
  { id: "empire", name: "Glory of the Empire", degenerate: "Domination", bonus: "Military production and city strength.", cost: "Unrest and a thinner trust.", unlock: "A second city.", gold: 70, sciencePct: 0, prodPct: 0.06, growthPct: 0, faith: 0, cohesion: 1, unrest: 2 },
  { id: "harmony", name: "Harmony", degenerate: "Quietism", bonus: "Cohesion, family, and slower corruption.", cost: "War production suffers.", unlock: "Turn 30.", gold: 45, sciencePct: 0, prodPct: -0.05, growthPct: 0.02, faith: 1, cohesion: 5, unrest: -2 },
];

export const STRUCTURES: AxisDef[] = [
  { id: "chiefdom", name: "Chiefdom", degenerate: "Despotism", bonus: "Cheap to hold. The chief's word is the law.", cost: "Little science, and a small host.", unlock: "The starting structure.", gold: 0, sciencePct: -0.05, prodPct: 0, growthPct: 0.04, faith: 0, cohesion: 1, unrest: 0 },
  { id: "monarchy", name: "Monarchy", degenerate: "Tyranny", bonus: "A seal that can tax and raise a host.", cost: "The court spends gold on itself.", unlock: "A city of size 3, or turn 16.", gold: 35, sciencePct: 0, prodPct: 0.03, growthPct: 0, faith: 0, cohesion: 2, unrest: 0 },
  { id: "aristocracy", name: "Aristocracy", degenerate: "Oligarchy", bonus: "Noble horse and a steady court.", cost: "The commons pay, and resent it.", unlock: "Turn 24.", gold: 40, sciencePct: 0, prodPct: 0.04, growthPct: -0.02, faith: 0, cohesion: -1, unrest: 1 },
  { id: "republic", name: "Republic", degenerate: "Democracy", bonus: "Science, trade, and consent.", cost: "War votes slowly. A crowd can unseat you.", unlock: "Classical era, or currency.", gold: 60, sciencePct: 0.06, prodPct: 0, growthPct: 0, faith: 0, cohesion: 1, unrest: 0 },
  { id: "theocracy", name: "Theocracy", degenerate: "Hierocracy", bonus: "Faith, censure, and a loyal church.", cost: "Science and merchants suffer.", unlock: "Theology, or a zealous faith.", gold: 50, sciencePct: -0.08, prodPct: 0, growthPct: 0, faith: 3, cohesion: 3, unrest: -1 },
  { id: "imperial", name: "Imperial Monarchy", degenerate: "Dominate", bonus: "A wide levy and held provinces.", cost: "Distance and decadence.", unlock: "Three cities.", gold: 80, sciencePct: 0, prodPct: 0.05, growthPct: 0, faith: 0, cohesion: 0, unrest: 1 },
  { id: "feudal", name: "Feudal Monarchy", degenerate: "Feudal anarchy", bonus: "Knights and local lords raise men cheaply.", cost: "The writ is shared. Fragmentation is easier.", unlock: "Feudalism.", gold: 45, sciencePct: -0.03, prodPct: 0.05, growthPct: 0, faith: 0, cohesion: -1, unrest: 1 },
  { id: "absolute", name: "Absolute Monarchy", degenerate: "Tyranny of the court", bonus: "Tax and a standing host.", cost: "Consent thins. The People watch the court.", unlock: "Banking.", gold: 90, sciencePct: 0, prodPct: 0.04, growthPct: 0, faith: 0, cohesion: 2, unrest: 2 },
  { id: "confederation", name: "Confederation", degenerate: "Faction", bonus: "Cities keep their customs. Culture rises.", cost: "A weak center. The levy is uneven.", unlock: "Guilds.", gold: 55, sciencePct: 0.02, prodPct: -0.03, growthPct: 0, faith: 0, cohesion: -2, unrest: 0 },
  { id: "constitutional", name: "Constitutional Monarchy", degenerate: "Parliamentary deadlock", bonus: "Crown and consent together. Science holds.", cost: "Laws take longer, and nobles bargain.", unlock: "Banking and a republic's memory, or turn 180.", gold: 85, sciencePct: 0.05, prodPct: 0, growthPct: 0, faith: 0, cohesion: 2, unrest: -1 },
  { id: "dictatorship", name: "Dictatorship", degenerate: "Police state", bonus: "Order by command. Crime falls.", cost: "Trust and institutional loyalty drain.", unlock: "Electricity, or a revolution.", gold: 70, sciencePct: -0.04, prodPct: 0.06, growthPct: 0, faith: 0, cohesion: 3, unrest: -2 },
  { id: "nationalist", name: "Nationalist Populism", degenerate: "Ochlocracy", bonus: "The levy answers a story of the nation.", cost: "Minorities and merchants grow wary. Science narrows.", unlock: "Only by revolution.", gold: 0, sciencePct: -0.05, prodPct: 0.04, growthPct: 0, faith: 0, cohesion: 3, unrest: 1 },
  { id: "communist", name: "Communist Rule", degenerate: "Party oligarchy", bonus: "The levy and production answer the party.", cost: "Merchants and the old church lose the seal.", unlock: "Only by revolution.", gold: 0, sciencePct: 0.02, prodPct: 0.05, growthPct: -0.03, faith: -1, cohesion: 2, unrest: 0 },
];

const FIT: Record<string, StructureId[]> = {
  survival: ["chiefdom", "monarchy", "confederation"],
  "glory-god": ["theocracy", "monarchy", "absolute"],
  liberation: ["republic", "constitutional", "confederation"],
  equality: ["republic", "communist", "constitutional"],
  excellence: ["republic", "aristocracy", "constitutional"],
  empire: ["imperial", "absolute", "dictatorship", "monarchy"],
  harmony: ["confederation", "chiefdom", "constitutional"],
};

export function telosOf(id: string): AxisDef {
  return TELOI.find((t) => t.id === id) ?? TELOI[0];
}

export function structureOf(id: string): AxisDef {
  return STRUCTURES.find((s) => s.id === id) ?? STRUCTURES[0];
}

export function pairingFit(telos: string, structure: string): "fit" | "strain" | "plain" {
  const fit = FIT[telos] ?? [];
  if (fit.includes(structure as StructureId)) return "fit";
  if ((telos === "glory-god" && (structure === "republic" || structure === "communist")) || (telos === "liberation" && (structure === "theocracy" || structure === "dictatorship" || structure === "absolute"))) return "strain";
  if (telos === "equality" && (structure === "aristocracy" || structure === "feudal" || structure === "absolute")) return "strain";
  return "plain";
}

export function governmentMods(p: Player) {
  const t = telosOf(p.telos || "survival");
  const s = structureOf(p.structure || "chiefdom");
  const fit = pairingFit(t.id, s.id);
  const anarchy = (p.anarchy ?? 0) > 0;
  return {
    sciencePct: t.sciencePct + s.sciencePct + (anarchy ? -0.35 : 0),
    prodPct: t.prodPct + s.prodPct + (anarchy ? -0.4 : 0),
    growthPct: t.growthPct + s.growthPct + (anarchy ? -0.2 : 0),
    cohesion: t.cohesion + s.cohesion + (fit === "fit" ? 4 : fit === "strain" ? -5 : 0),
    unrest: t.unrest + s.unrest + (fit === "strain" ? 3 : 0) + (anarchy ? 6 : 0),
    faith: t.faith + s.faith,
  };
}

export function unlockWhy(g: Game, p: Player, kind: "telos" | "structure", id: string): string | null {
  if (kind === "telos") {
    if (id === "survival") return null;
    if (id === "glory-god" && (g.turn >= 20 || g.cities.some((c) => c.ownerId === p.id && c.buildings.includes("temple")))) return null;
    if (id === "liberation" && g.turn >= 40) return null;
    if (id === "equality" && g.turn >= 50) return null;
    if (id === "excellence" && p.techs.includes("writing")) return null;
    if (id === "empire" && g.cities.filter((c) => c.ownerId === p.id).length >= 2) return null;
    if (id === "harmony" && g.turn >= 30) return null;
    return telosOf(id).unlock;
  }
  if (id === "nationalist" || id === "communist") return "This structure arrives by revolution, not by decree.";
  if (id === "chiefdom") return null;
  if (id === "monarchy" && (g.turn >= 16 || g.cities.some((c) => c.ownerId === p.id && c.pop >= 3))) return null;
  if (id === "aristocracy" && g.turn >= 24) return null;
  if (id === "republic" && (eraBand(g.turn).from >= 76 || p.techs.includes("currency"))) return null;
  if (id === "theocracy" && (p.techs.includes("theology") || p.faithGrade === "zealous")) return null;
  if (id === "imperial" && g.cities.filter((c) => c.ownerId === p.id).length >= 3) return null;
  if (id === "feudal" && p.techs.includes("feudalism")) return null;
  if (id === "absolute" && p.techs.includes("banking")) return null;
  if (id === "confederation" && p.techs.includes("guilds")) return null;
  if (id === "constitutional" && (p.techs.includes("banking") || g.turn >= 180)) return null;
  if (id === "dictatorship" && (p.techs.includes("electricity") || p.regime?.id === "junta")) return null;
  return structureOf(id).unlock;
}

export function changeAxis(g: Game, p: Player, kind: "telos" | "structure", id: string): string {
  if ((p.anarchy ?? 0) > 0) return `The realm is in anarchy for ${p.anarchy} more turns.`;
  const why = unlockWhy(g, p, kind, id);
  if (why) return why;
  if (kind === "telos" && p.telos === id) return "That purpose is already the realm's.";
  if (kind === "structure" && p.structure === id) return "That structure already holds.";
  const def = kind === "telos" ? telosOf(id) : structureOf(id);
  if (p.gold < def.gold) return `Changing this costs ${def.gold} gold.`;
  p.gold -= def.gold;
  if (kind === "telos") p.telos = id as TelosId;
  else p.structure = id as StructureId;
  p.anarchy = kind === "structure" ? 4 : 3;
  p.order.unrest = clamp(p.order.unrest + 8);
  p.order.legitimacy = clamp(p.order.legitimacy - 4);
  const fit = pairingFit(p.telos, p.structure);
  return `${kind === "telos" ? "The purpose" : "The structure"} is now ${def.name}. Anarchy lasts ${p.anarchy} turns.${fit === "strain" ? " This pairing does not sit easily." : fit === "fit" ? " The pairing fits." : ""}`;
}

export function tickGovernment(g: Game, p: Player): string[] {
  const notes: string[] = [];
  p.telos ??= "survival";
  p.structure ??= "chiefdom";
  p.anarchy ??= 0;
  if (p.anarchy > 0) {
    p.anarchy -= 1;
    if (p.anarchy === 0 && p.isHuman) notes.push("The anarchy ends. The new settlement can work, if the People allow it.");
  }
  const mods = governmentMods(p);
  p.order.cohesion = clamp(p.order.cohesion + mods.cohesion * 0.04);
  p.order.unrest = clamp(p.order.unrest + mods.unrest * 0.05);
  if (mods.faith) p.faith += Math.max(0, mods.faith * 0.15);

  const liberal = p.structure === "republic" || p.structure === "constitutional";
  const uni = p.order.institutions.find((i) => i.id === "university");
  const hot = uni?.founded && (p.uniGrade === "hotbed" || (g.turn >= 221 && uni.agenda === "radical" && uni.independence > 55));
  if (hot && liberal && (p.people ?? 50) < 36 && g.turn % 9 === 0) {
    const belief = revolutionaryBelief(p);
    p.revBelief = belief;
    p.structure = belief === "communist" ? "communist" : "nationalist";
    p.anarchy = 5;
    p.order.unrest = clamp(p.order.unrest + 12);
    notes.push(belief === "communist"
      ? "The liberal settlement falls. The revolutionaries believed in equality, and the seal passes to a communist rule."
      : "The liberal settlement falls. The revolutionaries believed in the nation, and the seal passes to a nationalist populism.");
  } else if (hot && !liberal && p.structure !== "theocracy" && g.turn % 11 === 0 && (p.people ?? 50) < 32) {
    p.structure = p.faithGrade === "zealous" ? "theocracy" : "republic";
    p.anarchy = 4;
    notes.push(p.structure === "theocracy"
      ? "An autocratic settlement falls toward the altar."
      : "An autocratic settlement falls toward a liberal one.");
  }
  return notes;
}
