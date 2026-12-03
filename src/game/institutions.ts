import type { Game, Player } from "./types";
import { consentScore } from "./legitimacy";

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

function inst(p: Player, id: "church" | "university") {
  return p.order.institutions.find((i) => i.id === id)!;
}

export function tickInstitutions(g: Game, p: Player): string[] {
  const notes: string[] = [];
  const church = inst(p, "church");
  const uni = inst(p, "university");
  const shrines = g.cities.filter((c) => c.ownerId === p.id && c.buildings.some((b) => b === "shrine" || b === "temple")).length;
  const libraries = g.cities.filter((c) => c.ownerId === p.id && c.buildings.includes("library")).length;
  if (church.founded) {
    church.power = clamp(church.power + (shrines > 0 ? 0.35 : -0.15) + (p.policies.includes("tradition") ? 0.2 : 0), 4, 90);
    church.corruption = clamp(church.corruption + (p.order.peaceStreak > 8 ? 0.25 : 0.08) + (church.independence < 20 ? 0.2 : 0));
    church.health = clamp(church.health + (58 - church.health) * 0.04 - church.corruption * 0.02 + (p.order.feudal ? -0.6 : 0));
    if (church.corruption > 55 && church.agenda === "pastoral" && p.order.peaceStreak > 10) church.agenda = "worldly";
    if (church.health < 28 && g.turn % 7 === 0) notes.push("The rites are thin. A generation of poor teaching shows.");
  }
  if (!uni.founded && p.techs.includes("writing")) {
    uni.founded = true;
    uni.power = 16;
    uni.health = 48;
    uni.attitude = 6;
    notes.push("A school keeps the writing. The universities are a power of their own.");
  }
  if (uni.founded) {
    uni.power = clamp(uni.power + (libraries > 0 ? 0.4 : -0.1) + (p.policies.includes("liberty") ? 0.15 : 0), 4, 85);
    uni.corruption = clamp(uni.corruption + (p.order.peaceStreak > 10 ? 0.18 : 0.06));
    uni.health = clamp(uni.health + (52 - uni.health) * 0.04 - uni.corruption * 0.015 + (p.order.feudal ? -0.8 : 0.05));
    if (uni.agenda === "scholastic" && uni.independence > 60 && p.policies.includes("command")) uni.agenda = "radical";
    if (p.order.feudal && uni.health < 35) uni.power = clamp(uni.power - 0.4, 4, 85);
  }
  return notes;
}

export function influenceInstitution(p: Player, which: "church" | "university", action: string): string {
  const body = inst(p, which);
  if (which === "university" && !body.founded && action !== "found") return "There is no university yet. Writing founds one, or you may endow a hall for 45 gold.";
  if (action === "found" && which === "university") {
    if (body.founded) return "The universities already exist.";
    if (p.gold < 45) return "A hall costs 45 gold.";
    p.gold -= 45;
    body.founded = true;
    body.power = 18;
    body.health = 50;
    body.attitude = 12;
    body.independence = 36;
    return "You endow a hall. It will not stay your clerk's office.";
  }
  if (!body.founded) return "That institution is not standing.";
  const cost = action === "endow" ? 40 : action === "appoint" ? 30 : action === "pressure" ? 15 : 20;
  if (p.gold < cost) return `That costs ${cost} gold.`;
  p.gold -= cost;
  if (action === "endow") {
    body.health = clamp(body.health + 8);
    body.power = clamp(body.power + 4);
    body.independence = clamp(body.independence + 4);
    body.attitude = clamp(body.attitude + 8, -100, 100);
    body.corruption = clamp(body.corruption + 2);
    p.order.consent = consentScore(p);
    return which === "church" ? "You endow the rites. They are healthier, and a little less yours." : "You endow the schools. Competence rises. So does their independence.";
  }
  if (action === "appoint") {
    body.attitude = clamp(body.attitude + 16, -100, 100);
    body.independence = clamp(body.independence - 10);
    body.corruption = clamp(body.corruption + 12);
    body.health = clamp(body.health - 3);
    p.order.legitimacy = clamp(p.order.legitimacy - 2);
    p.order.consent = consentScore(p);
    return "A friend takes the chair. The institution will speak for you. Its competence will not.";
  }
  if (action === "pressure") {
    body.attitude = clamp(body.attitude - 14, -100, 100);
    body.independence = clamp(body.independence - 8);
    body.health = clamp(body.health - 6);
    p.order.legitimacy = clamp(p.order.legitimacy - 5);
    p.order.cohesion = clamp(p.order.cohesion - 3);
    p.order.consent = consentScore(p);
    return which === "church" ? "You lean on the rites. They go quiet, and the seal looks smaller." : "You censor the schools. The books thin. So does goodwill.";
  }
  if (action === "privilege") {
    body.independence = clamp(body.independence + 12);
    body.attitude = clamp(body.attitude + 10, -100, 100);
    body.power = clamp(body.power + 4);
    p.order.legitimacy = clamp(p.order.legitimacy + 1);
    p.order.consent = consentScore(p);
    return "You grant a privilege. They will bless more of your laws, and ignore more of your orders.";
  }
  p.gold += cost;
  return "That is not a lever this institution has.";
}

export function hostileBlock(p: Player, kind: "law" | "science"): string | null {
  const church = inst(p, "church");
  const uni = inst(p, "university");
  if (kind === "law" && church.founded && church.attitude < -40 && church.power > 35) {
    return "The rites withhold their name. Fund them, appoint a friend, or grant a privilege before this law will be cried.";
  }
  if (kind === "science" && uni.founded && uni.attitude < -35 && uni.power > 30) return "hostile";
  return null;
}
