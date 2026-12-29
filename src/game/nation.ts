import { citiesOf, happiness, human } from "./model";
import { RULES } from "./data";
import type { Game, Player } from "./types";

export type InstId = "church" | "university" | "army" | "nobility" | "merchants" | "press" | "watch";
export type Lever = "fund" | "control" | "honor" | "free";
export type ControlLevel = "free" | "guided" | "controlled" | "absorbed";

export interface Body {
  id: InstId;
  loyalty: number;
  independence: number;
  health: number;
  corruption: number;
  control: ControlLevel;
  auto: boolean;
  funded: number;
}

export interface Meters {
  mood: number;
  loyalty: number;
  trust: number;
  virtue: number;
  vitality: number;
}

export interface NationMind {
  meters: Meters;
  prev: Meters;
  tax: number;
  budget: { army: number; church: number; universities: number; intelligence: number; works: number; court: number };
  bodies: Body[];
  telosPoints: Record<string, number>;
  proclamations: number[];
  telosLead: number;
  crisis: "calm" | "strain" | "crisis" | "collapse";
  crisisTurns: number;
  bankrupt: number;
  heretics: number;
  revolutionaries: number;
  stateLine: boolean;
  telosHeld: number;
  peopleId: string;
  identity: number;
  stateless: boolean;
  communities: { cityId: string; hostId: string; size: number; identity: number; status: string; stance: "loyal" | "quiet" | "disloyal" }[];
  collapseNote: string;
}

const TELOS = ["survival", "glory-god", "liberation", "equality", "excellence", "empire", "harmony"];

function clamp(n: number, a = 0, b = 100) {
  return Math.max(a, Math.min(b, n));
}

function freshBodies(): Body[] {
  const ids: InstId[] = ["church", "university", "army", "nobility", "merchants", "press", "watch"];
  return ids.map((id) => ({ id, loyalty: 55, independence: 40, health: 55, corruption: 10, control: "guided", auto: false, funded: 0 }));
}

export function mindOf(p: Player): NationMind {
  const bag = p as Player & { mind?: NationMind };
  if (!bag.mind) {
    bag.mind = {
      meters: { mood: 58, loyalty: 56, trust: 54, virtue: 60, vitality: 57 },
      prev: { mood: 58, loyalty: 56, trust: 54, virtue: 60, vitality: 57 },
      tax: 20,
      budget: { army: 20, church: 15, universities: 10, intelligence: 5, works: 30, court: 20 },
      bodies: freshBodies(),
      telosPoints: Object.fromEntries(TELOS.map((id) => [id, id === "survival" ? 20 : 4])),
      proclamations: [],
      telosLead: 0,
      crisis: "calm",
      crisisTurns: 0,
      bankrupt: 0,
      heretics: 0,
      revolutionaries: 0,
      stateLine: true,
      telosHeld: 0,
      peopleId: p.tribeId,
      identity: 80,
      stateless: false,
      communities: [],
      collapseNote: "",
    };
  }
  return bag.mind;
}

export function peopleCount(g: Game, p: Player): number {
  const id = mindOf(p).peopleId || p.tribeId;
  let n = 0;
  const seen = new Set<string>();
  for (const c of g.cities) {
    const realm = (c as CityMix & { realm?: { mix: Record<string, number> } }).realm;
    const mix = realm?.mix ?? (c as CityMix).mix;
    if (mix?.[id]) {
      n += mix[id];
      seen.add(c.id);
    } else if (c.ownerId === p.id && (!mix || (mix[id] == null && (mix.unknown != null || Object.keys(mix).length === 0)))) {
      n += mix?.unknown ?? c.pop;
      seen.add(c.id);
    }
  }
  for (const com of mindOf(p).communities) {
    if (!seen.has(com.cityId)) n += com.size;
  }
  return Math.round(n * 10) / 10;
}

export function seedCommunities(g: Game, p: Player) {
  const mind = mindOf(p);
  const id = mind.peopleId || p.tribeId;
  for (const c of g.cities) {
    if (c.ownerId === p.id) continue;
    const realm = (c as CityMix & { realm?: { mix: Record<string, number> } }).realm;
    const mix = realm?.mix ?? (c as CityMix).mix;
    const size = mix?.[id] ?? 0;
    if (size <= 0) continue;
    const have = mind.communities.find((com) => com.cityId === c.id);
    if (have) have.size = size;
    else mind.communities.push({ cityId: c.id, hostId: c.ownerId, size, identity: mind.identity, status: "subjects", stance: "quiet" });
  }
}

interface CityMix {
  mix?: Record<string, number>;
  peopleId?: string;
  loyalty?: number;
}

export function ensureCityPeople(g: Game) {
  for (const c of g.cities) {
    const city = c as typeof c & CityMix;
    const owner = g.players.find((p) => p.id === c.ownerId);
    const pid = owner ? mindOf(owner).peopleId || owner.tribeId : "unknown";
    city.peopleId ??= pid;
    city.mix ??= { [city.peopleId]: c.pop };
    city.loyalty ??= 60;
  }
}

export function trend(now: number, prev: number): string {
  if (now > prev + 0.4) return "↑";
  if (now < prev - 0.4) return "↓";
  return "→";
}

export function proclamationCost(p: Player, turn: number): number {
  const recent = mindOf(p).proclamations.filter((t) => turn - t < 20).length;
  return 10 + recent * 5;
}

export function proclaim(g: Game, p: Player, telos: string): string {
  const mind = mindOf(p);
  const cost = proclamationCost(p, g.turn);
  if (p.order.legitimacy < cost) return `A proclamation costs ${cost} legitimacy.`;
  if (!TELOS.includes(telos)) return "No such purpose.";
  p.order.legitimacy -= cost;
  mind.telosPoints[telos] = (mind.telosPoints[telos] ?? 0) + 18;
  mind.proclamations.push(g.turn);
  return `Proclaimed. ${telos} gains 18. The cost was ${cost} legitimacy.`;
}

export function setTax(p: Player, rate: number): string {
  mindOf(p).tax = clamp(Math.round(rate), 0, 60);
  return `Tax is ${mindOf(p).tax}%.`;
}

export function lever(p: Player, id: InstId, act: Lever): string {
  const body = mindOf(p).bodies.find((b) => b.id === id);
  if (!body) return "No such institution.";
  if (act === "fund") {
    if (p.gold < 10) return "Institution funding is paused while the treasury is below 10 gold.";
    if (p.gold < 20) return "Funding costs 20 gold.";
    p.gold -= 20;
    body.loyalty = clamp(body.loyalty + 3);
    body.independence = clamp(body.independence - 1);
    body.corruption = clamp(body.corruption + 2);
    body.funded += 20;
    return `${id} funded. Loyalty +3, independence -1, corruption +2.`;
  }
  if (act === "control") {
    body.control = body.control === "free" ? "guided" : body.control === "guided" ? "controlled" : "absorbed";
    const drop = body.control === "guided" ? 2 : body.control === "controlled" ? 4 : 6;
    body.loyalty = clamp(body.loyalty - drop);
    body.independence = clamp(body.independence - 8);
    return `${id} is ${body.control}. Loyalty -${drop}.`;
  }
  if (act === "honor") {
    if (p.order.legitimacy < 4) return "Honor costs 4 legitimacy.";
    p.order.legitimacy -= 4;
    body.loyalty = clamp(body.loyalty + 2);
    body.independence = clamp(body.independence + 1);
    return `${id} honored. Loyalty +2, independence +1.`;
  }
  body.control = "free";
  body.independence = clamp(body.independence + 2);
  body.health = clamp(body.health + 1);
  return `${id} left free. It follows its own agenda.`;
}

export function toggleAuto(p: Player, id: InstId): string {
  const body = mindOf(p).bodies.find((b) => b.id === id);
  if (!body) return "No such institution.";
  body.auto = !body.auto;
  return body.auto ? `${id} is auto-managed. The standing budget is shown on the card.` : `${id} is now managed manually.`;
}

function addTelos(mind: NationMind, id: string, n: number) {
  mind.telosPoints[id] = (mind.telosPoints[id] ?? 0) + n;
}

/** Current People meter: rounded average of the five meters plus the happiness adjustment, clamped to 0-100. Shared by tickNation and the UI. */
export function peopleBreakdown(g: Game, p: Player) {
  const m = mindOf(p).meters;
  const avg = Math.round((m.mood + m.loyalty + m.trust + m.virtue + m.vitality) / 5);
  const h = happiness(g, p).total;
  const adj = h < 0 ? -Math.min(10, -h) : h >= RULES.goldenAt ? 2 : 0;
  const total = clamp(avg + adj);
  return { m, avg, h, adj, total };
}

export function tickNation(g: Game, p: Player): string[] {
  const notes: string[] = [];
  if (p.eliminated) return notes;
  ensureCityPeople(g);
  const mind = mindOf(p);
  mind.prev = { ...mind.meters };
  for (const id of Object.keys(p.opinion)) {
    let v = p.opinion[id] ?? 0;
    if (v > 0) v = Math.max(0, v - 1);
    else if (v < 0) v = Math.min(0, v + 1);
    p.opinion[id] = Math.max(-100, Math.min(100, v));
  }
  const cities = citiesOf(g, p.id);

  if (mind.tax > 30) mind.meters.mood = clamp(mind.meters.mood - 2 * Math.floor((mind.tax - 30) / 10 + 1));
  else {
    const room = Math.max(0, 88 - mind.meters.mood);
    mind.meters.mood = clamp(mind.meters.mood + room * 0.04);
  }
  if (mind.meters.mood > 74) mind.meters.virtue = clamp(mind.meters.virtue - (mind.meters.mood - 74) * 0.03);
  if (p.gold < 0) {
    p.debt = Math.min(480, p.debt + Math.round(-p.gold));
    p.gold = 0;
  }

  for (const body of mind.bodies) {
    if (body.auto && p.gold >= 10) {
      const cost = 8;
      if (p.gold >= cost && (body.loyalty < 40 || body.loyalty > 70 || body.health < 45)) {
        p.gold -= cost;
        body.loyalty = clamp(body.loyalty + (body.loyalty < 55 ? 2 : -1));
        body.health = clamp(body.health + 1);
        body.corruption = clamp(body.corruption + 1);
      }
    }
    if (body.control === "controlled") body.loyalty = clamp(body.loyalty - 4);
    if (body.control === "absorbed") body.loyalty = clamp(body.loyalty - 6);
    if (body.control === "guided") body.loyalty = clamp(body.loyalty - 2);
    if (body.control === "free") {
      body.independence = clamp(body.independence + 2);
      body.health = clamp(body.health + 1);
    }
    if (body.corruption > 50) mind.meters.trust = clamp(mind.meters.trust - 1);
    if (body.loyalty < 30) body.independence = clamp(body.independence + 1);
  }

  const church = mind.bodies.find((b) => b.id === "church")!;
  const uni = mind.bodies.find((b) => b.id === "university")!;
  if (church.funded > 0) church.health = clamp(church.health - 0.4);
  const grade = p.faithGrade;
  if (grade === "zealous" || grade === "reverent" || grade === "devout") mind.meters.virtue = clamp(mind.meters.virtue + 0.6);
  if (grade === "hypocritical" || grade === "antithetical") {
    mind.heretics += 1;
    mind.meters.virtue = clamp(mind.meters.virtue - 0.5);
  }
  if (mind.heretics >= 5 && g.turn % 12 === 0) notes.push("Heretic share is high enough for a schism.");
  const rift = mind as typeof mind & { schism?: number };
  if (mind.heretics >= 8 && church.health < 48) rift.schism = (rift.schism ?? 0) + 1;
  else rift.schism = Math.max(0, (rift.schism ?? 0) - 1);
  if ((rift.schism ?? 0) === 3) notes.push("A dispute over the rite has begun.");
  if ((rift.schism ?? 0) === 6) {
    mind.meters.trust = clamp(mind.meters.trust - 4);
    church.loyalty = clamp(church.loyalty - 8);
    notes.push("The dispute has become a schism.");
    rift.schism = 0;
    mind.heretics = Math.max(0, mind.heretics - 3);
  }
  if (uni.funded > 0) mind.revolutionaries += 0.4;
  if (p.uniGrade === "hotbed") mind.revolutionaries += 1;
  mind.meters.virtue = clamp(mind.meters.virtue - (p.gold > 200 ? 0.15 : 0));
  if (mind.meters.virtue < 8) mind.meters.virtue = 8;
  mind.meters.vitality = clamp(mind.meters.vitality + (mind.meters.virtue - 50) * 0.02);
  if (cities.length && mind.meters.vitality < 18) mind.meters.vitality = 18;
  mind.meters.loyalty = clamp(mind.meters.loyalty + (p.order.legitimacy - 50) * 0.02);
  mind.meters.trust = clamp(mind.meters.trust + (mind.meters.virtue - mind.meters.trust) * 0.03);

  for (const id of TELOS) mind.telosPoints[id] = (mind.telosPoints[id] ?? 0) * 0.95;
  if (church.funded) addTelos(mind, "glory-god", 2);
  if (p.warWith.length) addTelos(mind, "empire", 2);
  if (uni.funded) addTelos(mind, "excellence", 2);
  if (mind.tax <= 15) addTelos(mind, "equality", 1);
  if (mind.bodies.every((b) => b.control === "free")) addTelos(mind, "liberation", 1);
  if (!p.warWith.length && p.order.unrest < 20) addTelos(mind, "harmony", 1);
  if (mind.meters.vitality < 35 || mind.crisis !== "calm") addTelos(mind, "survival", 2);
  const ranked = [...TELOS].sort((a, b) => (mind.telosPoints[b] ?? 0) - (mind.telosPoints[a] ?? 0));
  const lead = ranked[0];
  const current = p.telos || "survival";
  if (lead !== current && (mind.telosPoints[lead] ?? 0) >= (mind.telosPoints[current] ?? 0) * 1.25) {
    mind.telosLead += 1;
    if (mind.telosLead >= 10) {
      p.telos = lead as Player["telos"];
      mind.telosLead = 0;
      p.order.legitimacy = clamp(p.order.legitimacy - 3);
      notes.push(`The nation's purpose has shifted to ${lead}. Legitimacy changed.`);
    }
  } else mind.telosLead = 0;

  const low = [mind.meters.trust, mind.meters.mood, mind.meters.vitality].filter((n) => n < 35).length;
  if (p.gold < 0 || p.debt > 40 || p.deficitStreak > 0) mind.bankrupt += 1;
  else mind.bankrupt = Math.max(0, mind.bankrupt - 1);
  if (p.debt > 160) mind.meters.trust = clamp(mind.meters.trust - 1);
  if (mind.meters.trust < 15 && mind.meters.vitality < 15) mind.crisisTurns += 1;
  else mind.crisisTurns = 0;
  if (mind.crisisTurns >= 3 || mind.bankrupt >= 8 || p.debt > 280) mind.crisis = "collapse";
  else if ((mind.meters.trust < 25 && mind.meters.vitality < 25) || mind.bankrupt >= 4 || p.debt > 140 || mind.revolutionaries >= 10 || mind.heretics >= 8) mind.crisis = "crisis";
  else if (low >= 2 || p.gold < 0 || p.debt > 60) mind.crisis = "strain";
  else mind.crisis = "calm";

  if (mind.crisis === "collapse" && cities.length > 1 && !mind.stateless) {
    collapse(g, p);
    notes.push(mind.collapseNote);
  }
  if (!citiesOf(g, p.id).length && peopleCount(g, p) > 0) {
    mind.stateless = true;
    seedCommunities(g, p);
  }
  if (mind.stateless) tickStateless(g, p);

  if (mind.revolutionaries >= 10 && mind.meters.mood < 35 && g.turn % 7 === 0) {
    notes.push("Revolutionaries are past 10 and mood is under 35. A revolution can fire. Choose a side on the Regime screen.");
    (p as Player & { revolt?: boolean }).revolt = true;
  }

  // Happiness feeds the final People meter: -1 per unhappy point (max -10); +2 at happiness >= 10.
  p.people = peopleBreakdown(g, p).total;
  const rooted = grade === "zealous" || grade === "reverent" || grade === "devout" || p.stateFaith === "judaism" || p.tribeId === "samaritans";
  if (rooted && mind.meters.virtue >= 45) mind.identity = clamp(mind.identity + 0.12);
  else if (mind.meters.virtue < 35 || mind.meters.mood < 30) mind.identity = clamp(mind.identity - 0.08);
  else mind.identity = clamp(mind.identity + 0.02);
  return notes;
}

function collapse(g: Game, p: Player) {
  const mind = mindOf(p);
  const cities = citiesOf(g, p.id);
  if (!cities.length) return;
  const kept = [...cities].sort((a, b) => ((b as CityMix).loyalty ?? 50) - ((a as CityMix).loyalty ?? 50))[0];
  const lost: string[] = [];
  for (const city of cities) {
    if (city.id === kept.id) continue;
    const loyal = ((city as CityMix).loyalty ?? 50) >= 50;
    if (loyal) {
      city.ownerId = `city-${city.id}`;
      lost.push(`${city.name} stands independent`);
    } else {
      const rival = g.players.find((o) => o.id !== p.id && !o.eliminated);
      city.ownerId = rival?.id ?? `city-${city.id}`;
      lost.push(`${city.name} defects`);
    }
    for (const t of g.tiles) if (t.cityId === city.id) t.ownerId = city.ownerId;
  }
  kept.capital = true;
  p.capitalId = kept.id;
  for (const body of mind.bodies) {
    body.loyalty = 30;
    body.independence = 70;
    body.health = 50;
    body.corruption = 8;
  }
  mind.meters.mood = 22;
  mind.meters.trust = 20;
  mind.stateLine = false;
  p.telos = "survival";
  mind.crisis = "crisis";
  mind.crisisTurns = 0;
  mind.collapseNote = `No cities remain under your control. Last city: ${kept.name}. Other cities: ${lost.join("; ") || "none"}. Institutions reset. The people continue without a state.`;
  for (const o of g.players) {
    if (o.id === p.id) continue;
    if (o.warWith.includes(p.id)) {
      o.warWith = o.warWith.filter((id) => id !== p.id);
      p.warWith = p.warWith.filter((id) => id !== o.id);
    }
    o.truceUntil[p.id] = g.turn + 15;
  }
}

function tickStateless(g: Game, p: Player) {
  const mind = mindOf(p);
  if (!mind.communities.length) {
    seedCommunities(g, p);
  }
  p.gold += Math.max(1, mind.communities.length);
  for (const com of mind.communities) {
    if (com.status === "full") com.identity = clamp(com.identity - 1.2);
    else if (com.status === "crushed") com.identity = clamp(com.identity + 0.4);
    if (p.stateFaith && g.players.find((o) => o.id === com.hostId)?.stateFaith !== p.stateFaith) com.identity = clamp(com.identity + 0.2);
  }
}

export function statelessAct(g: Game, p: Player, act: string, cityId: string): string {
  const mind = mindOf(p);
  const com = mind.communities.find((c) => c.cityId === cityId) ?? mind.communities[0];
  if (!mind.stateless) return "Your people still hold a city.";
  if (!com) return "No community remains.";
  if (act === "preserve") {
    if (p.gold < 15) return "Preserve costs 15 gold.";
    p.gold -= 15;
    com.identity = clamp(com.identity + 6);
    return "Schools and worship maintained: identity rises.";
  }
  if (act === "petition") {
    com.status = com.status === "crushed" ? "subjects" : com.status === "subjects" ? "partial" : "full";
    return `The host hears the petition. Status is now ${com.status}.`;
  }
  if (act === "influence") {
    if (p.gold < 18) return "Influence costs 18 gold.";
    p.gold -= 18;
    const host = g.players.find((o) => o.id === com.hostId);
    if (host) host.opinion[p.id] = (host.opinion[p.id] ?? 0) + 4;
    return "Petition heard: relations with the host improve.";
  }
  if (act === "migrate") {
    com.size += 0.4;
    return "People move to this community.";
  }
  if (act === "rise") {
    const city = g.cities.find((c) => c.id === com.cityId);
    const host = city ? mindOf(g.players.find((o) => o.id === city.ownerId) ?? p) : null;
    if (!city || com.size < city.pop * 0.4) return "Rise needs your people at 40% or more of the city.";
    if (host && host.crisis === "calm") return "The host is not in Strain or Crisis.";
    city.ownerId = p.id;
    mind.stateless = false;
    p.capitalId = city.id;
    p.telos = "survival";
    return `${city.name} rises. A state again, under Survival.`;
  }
  if (act === "return") {
    if (p.gold < 80) return "Return costs 80 gold.";
    const tile = g.tiles.find((t) => !t.ownerId && t.elev !== "mountain" && !["ocean", "coast", "lake"].includes(t.terrain));
    if (!tile) return "No open land.";
    p.gold -= 80;
    return "A return needs a settler on open land.";
  }
  return "That is not a stateless act.";
}

export function chooseSide(g: Game, p: Player, side: "old" | "rebels"): string {
  const mind = mindOf(p);
  const liberal = p.structure === "republic" || p.structure === "constitutional";
  if (side === "rebels") {
    if (liberal) p.structure = mind.meters.mood < 25 && p.telos === "equality" ? "communist" : "nationalist";
    else if (p.structure === "theocracy") p.structure = "republic";
    else if (p.structure === "communist") p.structure = "republic";
    else p.structure = p.faithGrade === "zealous" ? "theocracy" : "republic";
    for (const body of mind.bodies) body.loyalty = clamp(body.loyalty + 8);
    p.order.legitimacy = clamp(p.order.legitimacy + 6);
  } else {
    mind.meters.trust = clamp(mind.meters.trust - 8);
    for (const body of mind.bodies) body.loyalty = 30;
    p.order.legitimacy = clamp(p.order.legitimacy - 6);
  }
  (p as Player & { revolt?: boolean }).revolt = false;
  mind.revolutionaries = 2;
  p.anarchy = 3;
  void g;
  return side === "rebels" ? "You sided with the rebels." : "You sided with the old order. You still play as your people.";
}

/** The starting people survive in Settlers and exile courts, and in the party that sets out before the first city. */
export function peopleInUnits(g: Game, p: Player): boolean {
  const unfounded = !p.originalCapitalId && !p.capitalId &&
    !g.cities.some((c) => c.founderId === p.id || c.ownerId === p.id);
  return g.units.some((u) => u.ownerId === p.id && u.hp > 0 &&
    (u.kind === "settler" || u.kind === "exile" || (u.promo ?? []).includes("exile") || unfounded));
}

export function checkEnd(g: Game) {
  const you = human(g);
  const mind = mindOf(you);
  const count = peopleCount(g, you);
  const inUnits = peopleInUnits(g, you);
  if (!citiesOf(g, you.id).length && mind.identity > 0 && count > 0) mind.stateless = true;
  if (((count <= 0 && !inUnits) || mind.identity <= 0) && !mind.stateless) {
    g.victory = { kind: "defeat", winnerId: "", text: "Your starting people are gone, by destruction or by full assimilation. You are defeated." };
    return;
  }
  if (mind.stateless && mind.identity <= 0) {
    g.victory = { kind: "defeat", winnerId: "", text: "Your starting people are gone, by destruction or by full assimilation. You are defeated." };
    return;
  }
  const telos = you.telos;
  if (telos && telos !== "survival" && telosMet(g, you, telos)) mind.telosHeld += 1;
  else mind.telosHeld = 0;
  if (mind.telosHeld >= 20 && !mind.stateless) {
    g.victory = { kind: "score", winnerId: you.id, text: `The ${telos} purpose was held for 20 turns. The game ends.` };
    return;
  }
  const scored = g as Game & { scored?: boolean };
  if (g.turn > 300 && !g.victory && !scored.scored) {
    scored.scored = true;
    const peopleLine = count > 0 && mind.identity >= 50;
    const stateLine = mind.stateLine;
    g.victory = {
      kind: "score",
      winnerId: you.id,
      text: stateLine && peopleLine
        ? "Continuity: the state line and the people line both held to turn 300."
        : `Turn 300. State line ${stateLine ? "held" : "broken"}. People line ${peopleLine ? "held" : "broken"}. The score is years sovereign plus your people's count and identity.`,
    };
  }
}

function telosMet(g: Game, p: Player, telos: string): boolean {
  const mind = mindOf(p);
  if (telos === "survival") return false;
  if (telos === "harmony") {
    const m = mind.meters;
    const band = mind.bodies.every((b) => b.loyalty >= 60 && b.loyalty <= 80 && b.independence >= 30 && b.independence <= 60);
    return m.mood >= 90 && m.loyalty >= 90 && m.trust >= 90 && m.virtue >= 90 && m.vitality >= 90 && band && !p.warWith.length && mind.crisis === "calm";
  }
  if (telos === "empire") {
    const caps = g.players.filter((o) => !o.eliminated || g.cities.some((c) => c.capital && c.ownerId === o.id));
    const held = g.players.filter((o) => {
      const cap = g.cities.find((c) => c.capital && (c.ownerId === o.id || (o as Player & { vassalOf?: string }).vassalOf === p.id));
      return !!cap && (cap.ownerId === p.id || (o as Player & { vassalOf?: string }).vassalOf === p.id);
    }).length;
    return caps.length > 0 && held / Math.max(1, g.players.length) >= 2 / 3;
  }
  if (telos === "glory-god") {
    let mine = 0;
    let all = 0;
    for (const c of g.cities) {
      all += c.pop;
      const owner = g.players.find((o) => o.id === c.ownerId);
      if (owner?.stateFaith === p.stateFaith) mine += c.pop;
    }
    const vice = 100 - mind.meters.virtue;
    return all > 0 && mine / all >= 2 / 3 && (p.faithGrade === "reverent" || p.faithGrade === "zealous") && vice < 20;
  }
  if (telos === "excellence") {
    const works = Object.keys(g.wonders).filter((id) => g.cities.some((c) => c.id === g.wonders[id] && c.ownerId === p.id)).length;
    return p.techs.includes("massMedia") && works >= 5 && (p.uniGrade === "academic" || p.uniGrade === "scholastic");
  }
  if (telos === "equality") {
    const others = g.players.filter((o) => !o.eliminated && o.telos === "equality").length;
    return mind.meters.trust >= 90 && others >= 3;
  }
  if (telos === "liberation") {
    const subjects = (p as Player & { subjects?: Record<string, string> }).subjects ?? {};
    const allFree = Object.values(subjects).every((s) => s === "full");
    const freed = (p as Player & { freed?: number }).freed ?? 0;
    return allFree && freed >= 5;
  }
  return false;
}
