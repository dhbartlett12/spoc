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
  { id: "survival", name: "Survival", degenerate: "Bare endurance", bonus: "Growth +8%. Science -4%. Cohesion +2.", cost: "Science and culture output stay low.", unlock: "Every tribe starts here.", gold: 0, sciencePct: -0.04, prodPct: 0, growthPct: 0.08, faith: 0, cohesion: 2, unrest: 0 },
  { id: "glory-god", name: "God's Glory", degenerate: "Zealotry", bonus: "Faith +2. Cohesion +4. Unrest -1. Science -6%.", cost: "Science is reduced. Merchant mood falls.", unlock: "A temple, or turn 20.", gold: 40, sciencePct: -0.06, prodPct: 0, growthPct: 0, faith: 2, cohesion: 4, unrest: -1 },
  { id: "liberation", name: "Liberation", degenerate: "License", bonus: "Science +4%. Production -4%. Cohesion -2. Unrest +1.", cost: "Military production is reduced.", unlock: "Turn 40.", gold: 50, sciencePct: 0.04, prodPct: -0.04, growthPct: 0, faith: 0, cohesion: -2, unrest: 1 },
  { id: "equality", name: "Equality", degenerate: "Levelling", bonus: "Science +2%. Growth +3%. Cohesion +1.", cost: "Noble mood falls. Elite units cost more trust.", unlock: "Turn 50.", gold: 55, sciencePct: 0.02, prodPct: 0, growthPct: 0.03, faith: 0, cohesion: 1, unrest: 0 },
  { id: "excellence", name: "Excellence", degenerate: "Pedantry", bonus: "Science +10%. Growth -4%.", cost: "Growth is reduced.", unlock: "Writing.", gold: 60, sciencePct: 0.1, prodPct: 0, growthPct: -0.04, faith: 0, cohesion: 0, unrest: 0 },
  { id: "empire", name: "Glory of the Empire", degenerate: "Domination", bonus: "Production +6%. Cohesion +1. Unrest +2.", cost: "Unrest rises. Trust falls.", unlock: "A second city.", gold: 70, sciencePct: 0, prodPct: 0.06, growthPct: 0, faith: 0, cohesion: 1, unrest: 2 },
  { id: "harmony", name: "Harmony", degenerate: "Quietism", bonus: "Growth +2%. Faith +1. Cohesion +5. Unrest -2. Production -5%.", cost: "War production is reduced.", unlock: "Turn 30.", gold: 45, sciencePct: 0, prodPct: -0.05, growthPct: 0.02, faith: 1, cohesion: 5, unrest: -2 },
];

export const STRUCTURES: AxisDef[] = [
  { id: "chiefdom", name: "Chiefdom", degenerate: "Despotism", bonus: "Growth +4%. Science -5%. Cohesion +1.", cost: "Science output is low. Host size is small.", unlock: "The starting structure.", gold: 0, sciencePct: -0.05, prodPct: 0, growthPct: 0.04, faith: 0, cohesion: 1, unrest: 0 },
  { id: "monarchy", name: "Monarchy", degenerate: "Tyranny", bonus: "Production +3%. Cohesion +2.", cost: "Court spending raises costs.", unlock: "A city of size 3, or turn 16.", gold: 35, sciencePct: 0, prodPct: 0.03, growthPct: 0, faith: 0, cohesion: 2, unrest: 0 },
  { id: "aristocracy", name: "Aristocracy", degenerate: "Oligarchy", bonus: "Production +4%. Growth -2%. Cohesion -1. Unrest +1.", cost: "Commons mood falls.", unlock: "Turn 24.", gold: 40, sciencePct: 0, prodPct: 0.04, growthPct: -0.02, faith: 0, cohesion: -1, unrest: 1 },
  { id: "republic", name: "Republic", degenerate: "Democracy", bonus: "Science +6%. Cohesion +1.", cost: "War declarations take longer. Unrest can remove the government.", unlock: "Classical era, or currency.", gold: 60, sciencePct: 0.06, prodPct: 0, growthPct: 0, faith: 0, cohesion: 1, unrest: 0 },
  { id: "theocracy", name: "Theocracy", degenerate: "Hierocracy", bonus: "Faith +3. Cohesion +3. Unrest -1. Science -8%.", cost: "Science and merchant income fall.", unlock: "Theology, or a zealous faith.", gold: 50, sciencePct: -0.08, prodPct: 0, growthPct: 0, faith: 3, cohesion: 3, unrest: -1 },
  { id: "imperial", name: "Imperial Monarchy", degenerate: "Dominate", bonus: "Production +5%. Unrest +1.", cost: "Distance raises decadence.", unlock: "Three cities.", gold: 80, sciencePct: 0, prodPct: 0.05, growthPct: 0, faith: 0, cohesion: 0, unrest: 1 },
  { id: "feudal", name: "Feudal Monarchy", degenerate: "Feudal anarchy", bonus: "Production +5%. Science -3%. Cohesion -1. Unrest +1.", cost: "Central control is weaker. Fragmentation is more likely.", unlock: "Feudalism.", gold: 45, sciencePct: -0.03, prodPct: 0.05, growthPct: 0, faith: 0, cohesion: -1, unrest: 1 },
  { id: "absolute", name: "Absolute Monarchy", degenerate: "Tyranny of the court", bonus: "Production +4%. Cohesion +2. Unrest +2.", cost: "Consent falls.", unlock: "Banking.", gold: 90, sciencePct: 0, prodPct: 0.04, growthPct: 0, faith: 0, cohesion: 2, unrest: 2 },
  { id: "confederation", name: "Confederation", degenerate: "Faction", bonus: "Science +2%. Production -3%. Cohesion -2.", cost: "Central control is weak. The levy is uneven.", unlock: "Guilds.", gold: 55, sciencePct: 0.02, prodPct: -0.03, growthPct: 0, faith: 0, cohesion: -2, unrest: 0 },
  { id: "constitutional", name: "Constitutional Monarchy", degenerate: "Parliamentary deadlock", bonus: "Science +5%. Cohesion +2. Unrest -1.", cost: "Laws take longer to change. Noble consent is required.", unlock: "Banking and a republic's memory, or turn 180.", gold: 85, sciencePct: 0.05, prodPct: 0, growthPct: 0, faith: 0, cohesion: 2, unrest: -1 },
  { id: "dictatorship", name: "Dictatorship", degenerate: "Police state", bonus: "Production +6%. Cohesion +3. Unrest -2. Science -4%.", cost: "Trust and institution loyalty fall.", unlock: "Electricity, or a revolution.", gold: 70, sciencePct: -0.04, prodPct: 0.06, growthPct: 0, faith: 0, cohesion: 3, unrest: -2 },
  { id: "nationalist", name: "Nationalist Populism", degenerate: "Ochlocracy", bonus: "Production +4%. Cohesion +3. Unrest +1. Science -5%.", cost: "Minority and merchant mood fall. Science is reduced.", unlock: "Only by revolution.", gold: 0, sciencePct: -0.05, prodPct: 0.04, growthPct: 0, faith: 0, cohesion: 3, unrest: 1 },
  { id: "communist", name: "Communist Rule", degenerate: "Party oligarchy", bonus: "Science +2%. Production +5%. Growth -3%. Faith -1. Cohesion +2.", cost: "Merchant and church power fall.", unlock: "Only by revolution.", gold: 0, sciencePct: 0.02, prodPct: 0.05, growthPct: -0.03, faith: -1, cohesion: 2, unrest: 0 },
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
  return `${kind === "telos" ? "The purpose" : "The structure"} is now ${def.name}. Anarchy lasts ${p.anarchy} turns.${fit === "strain" ? " This structure and purpose are a poor fit." : fit === "fit" ? " This structure and purpose fit." : ""}`;
}

export function tickGovernment(g: Game, p: Player): string[] {
  const notes: string[] = [];
  p.telos ??= "survival";
  p.structure ??= "chiefdom";
  p.anarchy ??= 0;
  if (p.anarchy > 0) {
    p.anarchy -= 1;
    if (p.anarchy === 0 && p.isHuman) notes.push("The anarchy has ended.");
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
      ? "The liberal government falls. A communist government takes power."
      : "The liberal government falls. A nationalist government takes power.");
  } else if (hot && !liberal && p.structure !== "theocracy" && g.turn % 11 === 0 && (p.people ?? 50) < 32) {
    p.structure = p.faithGrade === "zealous" ? "theocracy" : "republic";
    p.anarchy = 4;
    notes.push(p.structure === "theocracy"
      ? "The autocratic government falls. A theocracy takes power."
      : "The autocratic government falls. A republic takes power.");
  }
  return notes;
}
